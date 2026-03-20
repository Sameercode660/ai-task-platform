import os
import json
import time
import signal
import sys
from dotenv import load_dotenv
import redis
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure
from bson import ObjectId
from processor import process_task

load_dotenv()

# ── Config ──────────────────────────────────────────────
REDIS_HOST  = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT  = int(os.getenv("REDIS_PORT", 6379))
MONGO_URI   = os.getenv("MONGO_URI")
QUEUE_NAME  = "task-processing"  # must match the BullMQ queue name in Node.js

# BullMQ stores jobs in this Redis key
BULL_QUEUE_KEY = f"bull:{QUEUE_NAME}:wait"

# ── Connect to Redis ─────────────────────────────────────
print("Connecting to Redis...")
r = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, decode_responses=True)
r.ping()
print("Redis connected")

# ── Connect to MongoDB ───────────────────────────────────
print("Connecting to MongoDB...")
mongo_client = MongoClient(MONGO_URI)
db           = mongo_client.get_default_database()
tasks_col    = db["tasks"]
print("MongoDB connected")

# ── Helpers ──────────────────────────────────────────────
def update_task(task_id: str, update: dict):
    """Update task document in MongoDB."""
    tasks_col.update_one(
        {"_id": ObjectId(task_id)},
        {"$set": update}
    )

def push_log(task_id: str, log_line: str):
    """Append a single log line to the task's logs array."""
    tasks_col.update_one(
        {"_id": ObjectId(task_id)},
        {"$push": {"logs": log_line}}
    )

def process_job(job_data: dict):
    """Process a single job from the queue."""
    task_id   = job_data.get("taskId")
    input_text = job_data.get("inputText")
    operation  = job_data.get("operaton") or job_data.get("operation")

    print(f"[JOB] Processing task {task_id} | operation: {operation}")

    # 1. Mark task as running
    update_task(task_id, {
        "status": "running",
    })
    push_log(task_id, "[INFO] Worker picked up the job")

    try:
        # 2. Run the operation
        result, logs = process_task(operation, input_text)

        # 3. Save result and mark success
        update_task(task_id, {
            "status": "success",
            "result": result,
        })
        # Push all logs from processor
        for log in logs:
            push_log(task_id, log)

        push_log(task_id, "[INFO] Task completed successfully")
        print(f"[JOB] Task {task_id} completed — result: {result}")

    except Exception as e:
        # 4. Mark as failed with error message
        error_msg = str(e)
        update_task(task_id, {
            "status": "failed",
            "errorMessage": error_msg,
        })
        push_log(task_id, f"[ERROR] Task failed: {error_msg}")
        print(f"[JOB] Task {task_id} FAILED — {error_msg}")


def get_next_job():
    """
    BullMQ in Node.js stores jobs in a Redis list.
    Key format: bull:{queueName}:wait
    Each item is a job ID, and the actual job data is stored
    in a separate hash: bull:{queueName}:{jobId}
    """
    # Get next job ID from the wait list
    result = r.blpop(BULL_QUEUE_KEY, timeout=5)
    if not result:
        return None

    _, job_id = result
 

    # Get the actual job data from the hash
    job_key = f"bull:{QUEUE_NAME}:{job_id}"
    job_hash = r.hgetall(job_key)
     

    if not job_hash:
        # Try reading it as a string directly
        raw = r.get(job_key)
        print(f"[DEBUG] Job raw: {raw}")
        if raw:
            try:
                job = json.loads(raw)
                return job.get("data", job)
            except:
                return None
        return None

    # BullMQ stores job data as JSON string in 'data' field of the hash
    data_raw = job_hash.get("data")
    if data_raw:
        try:
            return json.loads(data_raw)
        except json.JSONDecodeError:
            print(f"[WARN] Could not parse job data: {data_raw}")
            return None

    return None
    """
    BullMQ stores jobs in Redis as a list.
    BRPOPLPUSH moves a job from 'wait' to 'active' atomically.
    We use BLPOP for simplicity — works fine for this assignment.
    """
    result = r.blpop(BULL_QUEUE_KEY, timeout=5)
    if not result:
        return None

    _, raw = result

    # BullMQ wraps the job — parse it
    try:
        job = json.loads(raw)
        # BullMQ job format: { "data": { taskId, inputText, operation }, ... }
        if "data" in job:
            return job["data"]
        return job
    except json.JSONDecodeError:
        print(f"[WARN] Could not parse job: {raw}")
        return None


# ── Graceful shutdown ────────────────────────────────────
running = True

def handle_shutdown(signum, frame):
    global running
    print("\n[WORKER] Shutting down gracefully...")
    running = False

signal.signal(signal.SIGTERM, handle_shutdown)
signal.signal(signal.SIGINT,  handle_shutdown)


# ── Main loop ────────────────────────────────────────────
print(f"[WORKER] Listening on queue: {BULL_QUEUE_KEY}")
print("[WORKER] Press Ctrl+C to stop\n")

while running:
    try:
        job_data = get_next_job()
        if job_data:
            process_job(job_data)
        # if no job, blpop already waited 5 seconds, loop again
    except redis.exceptions.ConnectionError:
        print("[ERROR] Redis connection lost, retrying in 5s...")
        time.sleep(5)
    except ConnectionFailure:
        print("[ERROR] MongoDB connection lost, retrying in 5s...")
        time.sleep(5)
    except Exception as e:
        print(f"[ERROR] Unexpected error: {e}")
        time.sleep(2)

print("[WORKER] Stopped.")