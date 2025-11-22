#!/usr/bin/env python3
"""
Start the backend server with enhanced MCP agent capabilities
"""
import os
import sys
import subprocess

# Change to the Backend directory
backend_dir = os.path.join(os.path.dirname(__file__), 'Backend')
os.chdir(backend_dir)

# Add Backend directory to Python path
sys.path.insert(0, backend_dir)

# Start the server
if __name__ == "__main__":
    try:
        subprocess.run([
            sys.executable, "-m", "uvicorn", 
            "app.main:app", 
            "--reload", 
            "--host", "0.0.0.0", 
            "--port", "8000"
        ], check=True)
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"Error starting server: {e}")