import time

def process_task(operation: str, input_text: str) -> tuple[str, list[str]]:
    
    logs = []
    logs.append(f"[INFO] Starting operation: {operation}")
    logs.append(f"[INFO] Input length: {len(input_text)} characters")

    start_time = time.time()

    if operation == "uppercase":
        result = input_text.upper()

    elif operation == "lowercase":
        result = input_text.lower()

    elif operation == "reverse":
        result = input_text[::-1]

    elif operation == "word_count":
        count = len(input_text.split())
        result = f"{count} words"

    else:
        raise ValueError(f"Unknown operation: {operation}")

    elapsed = round((time.time() - start_time) * 1000, 2)
    logs.append(f"[INFO] Operation completed in {elapsed}ms")
    logs.append(f"[INFO] Result: {result}")

    return result, logs