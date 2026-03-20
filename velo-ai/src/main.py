from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from src.routes import prediction, health, model, analysis

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Velo AI Service starting up...")
    yield
    # Shutdown
    print("🔄 Velo AI Service shutting down...")


app = FastAPI(
    title="Velo AI Service",
    description="AI-powered stock prediction service using LSTM models with technical indicators",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(health, prefix="/health", tags=["Health"])
app.include_router(prediction, prefix="/api/prediction", tags=["Prediction"])
app.include_router(model, prefix="/api/model", tags=["Model"])
app.include_router(analysis, prefix="/api/analysis", tags=["Analysis"])


@app.get("/")
async def root():
    return {
        "service": "Velo AI Service",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(
        "src.main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=port,
        
        
        
        
        reload=os.getenv("DEBUG", "true").lower() == "true"
    )
