import pandas as pd
from rapidfuzz import process, fuzz

UNIT_MAP = {
    'l': 1000, 'litre': 1000, 'liter': 1000,
    'ml': 1, 'millilitre': 1,
    'kg': 1000, 'kilogram': 1000,
    'g': 1, 'gram': 1, 'gm': 1,
    'pcs': 'pcs', 'piece': 'pcs', 'pieces': 'pcs'
}

def normalise_name(raw_name: str, canonical_names: list[str], threshold: int = 80) -> str:
    if not isinstance(raw_name, str):
        return str(raw_name)
    result = process.extractOne(raw_name, canonical_names, scorer=fuzz.token_sort_ratio)
    if result and result[1] >= threshold:
        return result[0]
    return raw_name

def standardise_unit(value, unit: str):
    try:
        val = float(value)
    except:
        val = 0.0
    
    if not isinstance(unit, str):
        return val, 'pcs'

    unit_lower = unit.lower().strip()
    if unit_lower in ['l', 'litre', 'liter']:
        return val * 1000, 'ml'
    if unit_lower in ['kg', 'kilogram']:
        return val * 1000, 'g'
    if unit_lower in UNIT_MAP:
        return val, UNIT_MAP[unit_lower]
    return val, unit_lower

def clean_inventory_data(df: pd.DataFrame, canonical_names: list[str]) -> dict:
    changes = []
    cleaned_rows = []
    error_count = 0
    
    # Expected columns somewhat fuzzy
    # e.g. Name, Product Name, Item Name
    # Qty, Quantity, Stock, Units
    # Price, Cost, Selling Price
    # Exp, Expiry, Expiry Date
    
    name_col = next((col for col in df.columns if 'name' in col.lower() or 'item' in col.lower()), None)
    qty_col = next((col for col in df.columns if 'qty' in col.lower() or 'quant' in col.lower() or 'stock' in col.lower()), None)
    price_col = next((col for col in df.columns if 'price' in col.lower() or 'cost' in col.lower()), None)
    exp_col = next((col for col in df.columns if 'exp' in col.lower()), None)
    unit_col = next((col for col in df.columns if 'unit' in col.lower() or 'uom' in col.lower()), None)

    for index, row in df.iterrows():
        try:
            raw_name = str(row[name_col]) if name_col else "Unknown Product"
            norm_name = normalise_name(raw_name, canonical_names)
            
            if raw_name != norm_name:
                changes.append({
                    "row": index + 1,
                    "field": "name",
                    "original_value": raw_name,
                    "normalised_value": norm_name,
                    "change_type": "name_alias"
                })
            
            qty = row[qty_col] if qty_col else 0
            price = row[price_col] if price_col else 0 
            exp = row[exp_col] if exp_col else None
            unit = row[unit_col] if unit_col else "pcs"

            cleaned_rows.append({
                "product_name": norm_name,
                "quantity_received": float(qty) if pd.notnull(qty) else 0,
                "selling_price": float(price) if pd.notnull(price) else 0,
                "expiry_date": str(exp) if pd.notnull(exp) else None,
                "unit": unit
            })
        except Exception as e:
            error_count += 1
            print(f"Error on row {index}: {e}")

    return {
        "cleaned_data": cleaned_rows,
        "changes": changes,
        "error_rows": error_count
    }
