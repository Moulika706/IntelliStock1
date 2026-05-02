from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import pandas as pd

from pipeline.cleaner import clean_inventory_data

router = APIRouter()

class CleanRequest(BaseModel):
    file_path: str
    upload_type: str
    canonical_names: List[str]

@router.post("/clean")
def clean_endpoint(req: CleanRequest):
    try:
        if req.upload_type == 'inventory':
            df = pd.read_csv(req.file_path)
            result = clean_inventory_data(df, req.canonical_names)
            return result
        else:
            # For billing, we just return basic parsed data for now
            df = pd.read_csv(req.file_path)
            # basic clean
            return {
                "cleaned_data": df.to_dict('records'),
                "changes": [],
                "error_rows": 0
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
