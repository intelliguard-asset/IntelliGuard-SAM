#!/bin/bash
set -eu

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
