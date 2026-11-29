import sys
import os

# Set VERCEL environment variable if running on Vercel
os.environ["VERCEL"] = "1"

# Add backend directory to sys.path
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
backend_dir = os.path.join(root_dir, "backend")

if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

try:
    from main import app
except Exception as e:
    import traceback
    err_msg = traceback.format_exc()
    from fastapi import FastAPI
    from fastapi.responses import JSONResponse
    app = FastAPI()
    @app.api_route("/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH"])
    async def fallback(path: str):
        return JSONResponse(status_code=500, content={"error": "Failed to load OfferTrust backend", "details": str(e), "traceback": err_msg})
