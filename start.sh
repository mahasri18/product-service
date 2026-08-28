#!/bin/bash

# Start user-service on port 8001
uvicorn main:app --app-dir /app/user-service --host 0.0.0.0 --port 8001 &

# Start product-service on port 8002
uvicorn main:app --app-dir /app/product-service --host 0.0.0.0 --port 8002 &

# Start order-service on port 8003
uvicorn main:app --app-dir /app/order-service --host 0.0.0.0 --port 8003 &

# Keep the main container process running
wait -n
