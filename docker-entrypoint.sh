#!/bin/bash
set -eu

export OMP_THREAD_LIMIT=1
export OMP_NUM_THREADS=1

cd /opt/ocr
/opt/ocr/bin/uvicorn app:app --host 127.0.0.1 --port 5001 &
ocr_pid=$!

cd /app
dotnet IntelliGuard.API.dll &
api_pid=$!

trap 'kill "$ocr_pid" "$api_pid" 2>/dev/null || true; wait || true' TERM INT

wait -n
status=$?
kill "$ocr_pid" "$api_pid" 2>/dev/null || true
wait || true
exit "$status"
