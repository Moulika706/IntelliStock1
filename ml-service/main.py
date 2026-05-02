import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from routers import predict, clean, retrain

load_dotenv()

app = FastAPI(title="IntelliStock ML Microservice")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router, prefix="/ml", tags=["Predict"])
app.include_router(clean.router, prefix="/ml", tags=["Clean"])
app.include_router(retrain.router, prefix="/ml", tags=["Retrain"])

@app.get("/ml/health")
def health_check():
    return {"status": "ok", "service": "IntelliStock ML API"}

@app.get("/ml/model-info")
def model_info():
    model_path = os.getenv("MODEL_PATH", "./models/xgboost_model.joblib")
    if os.path.exists(model_path):
        return {"status": "available", "version": "v1.0", "path": model_path}
    return {"status": "unavailable", "version": "unknown"}

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
