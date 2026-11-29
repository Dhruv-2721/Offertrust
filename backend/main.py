import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.database import Base, engine
from app.routers import auth, offers, consents, fraud, analytics, audit, public
from app.data.seed import seed_database

# Create tables
Base.metadata.create_all(bind=engine)

# Auto seed on initial startup
try:
    seed_database()
except Exception as e:
    print(f"Seed note: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="OfferTrust: Smart, Secure & Transparent Recruitment Offer Verification API"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(offers.router, prefix=settings.API_PREFIX)
app.include_router(consents.router, prefix=settings.API_PREFIX)
app.include_router(fraud.router, prefix=settings.API_PREFIX)
app.include_router(analytics.router, prefix=settings.API_PREFIX)
app.include_router(audit.router, prefix=settings.API_PREFIX)
app.include_router(public.router, prefix=settings.API_PREFIX)

@app.get("/api/health")
def health_check():
    return {
        "platform": "OfferTrust Verification Network",
        "tagline": "Verify Offers. Protect Trust. Empower Careers.",
        "status": "operational",
        "version": settings.VERSION
    }

# Frontend Static Assets & SPA Routing
frontend_dist_dir = r"C:\Users\Hp\.gemini\antigravity\scratch\offertrust\frontend\dist"
if os.path.exists(frontend_dist_dir):
    assets_dir = os.path.join(frontend_dist_dir, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Don't hijack api routes
        if full_path.startswith("api"):
            return {"error": "API route not found"}
        index_file = os.path.join(frontend_dist_dir, "index.html")
        return FileResponse(index_file)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
