#!/bin/bash
while true; do
  echo "[$(date -u +%FT%TZ)] supervisor: starting agents" >> runs/supervisor.log
  node index.mjs >> console.log 2>&1
  echo "[$(date -u +%FT%TZ)] supervisor: agents exited (code $?), restarting in 30s" >> runs/supervisor.log
  sleep 30
done
