from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

from pipeline.feature_engineering import build_features
from pipeline.trainer import predict_batch

router = APIRouter()

class PredictRequest(BaseModel):
    batch: Dict[str, Any]
    sales_history: List[Dict[str, Any]]

@router.post("/predict")
def predict_endpoint(req: PredictRequest):
    features = build_features(req.batch, req.sales_history)
    prediction = predict_batch(features)
    return prediction
