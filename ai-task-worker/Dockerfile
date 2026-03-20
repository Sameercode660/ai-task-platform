#  Builder  
FROM python:3.12-slim AS builder

WORKDIR /app

 
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

#  Stage 2: Production
FROM python:3.12-slim AS production

WORKDIR /app

# Create non-root user
RUN groupadd -r appgroup && useradd -r -g appgroup appuser

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy source code
COPY worker.py processor.py ./

# Give ownership to non-root user
RUN chown -R appuser:appgroup /app
USER appuser

CMD ["python", "worker.py"]
 