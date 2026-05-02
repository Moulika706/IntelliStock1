from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Dict, Any

from pipeline.trainer import train_model

router = APIRouter()

class RetrainRequest(BaseModel):
    feedback_data: List[Dict[str, Any]]

@router.post("/retrain")
def retrain_endpoint(req: RetrainRequest):
    result = train_model(req.feedback_data)
    return result
