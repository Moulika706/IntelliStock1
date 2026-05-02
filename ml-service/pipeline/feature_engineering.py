import pandas as pd

def build_features(batch: dict, sales_history: list[dict]) -> dict:
    df = pd.DataFrame(sales_history)
    if not df.empty and 'sold_at' in df.columns:
        df['sold_at'] = pd.to_datetime(df['sold_at'], utc=True)
    else:
        df = pd.DataFrame(columns=['sold_at', 'quantity_sold'])

    now = pd.Timestamp.now(tz='UTC')
    
    # Compute aggregates from sales history
    if not df.empty:
        last_7 = df[df['sold_at'] >= now - pd.Timedelta(days=7)]
        last_30 = df[df['sold_at'] >= now - pd.Timedelta(days=30)]
        last_365 = df[df['sold_at'] >= now - pd.Timedelta(days=365)]
        
        avg_7d = last_7['quantity_sold'].sum() / 7
        avg_30d = last_30['quantity_sold'].sum() / 30
        avg_365d = last_365['quantity_sold'].sum() / 365
    else:
        avg_7d = 0
        avg_30d = 0
        avg_365d = 0

    velocity_vs_seasonal = avg_7d / avg_365d if avg_365d > 0 else 1.0

    # Extract context tags and weather
    context = batch.get('context_tags', {})
    weather = batch.get('weather', {})
    
    return {
        'days_until_expiry': batch.get('days_until_expiry', 0),
        'quantity_remaining': batch.get('quantity_remaining', 0),
        'avg_daily_velocity_7d': avg_7d,
        'avg_daily_velocity_30d': avg_30d,
        'avg_daily_velocity_365d': avg_365d,
        'velocity_vs_seasonal_baseline': velocity_vs_seasonal,
        'week_of_year': context.get('week_of_year', now.weekofyear),
        'month_of_year': context.get('month_of_year', now.month),
        'festival_proximity_days': context.get('festival_proximity_days', 999) or 999,
        'festival_tier': context.get('festival_tier', 0),
        'is_salary_week': int(context.get('is_salary_week', False)),
        'is_weekend': int(context.get('is_weekend', False)),
        'current_temp_c': weather.get('temp_max', 25.0) if weather else 25.0,
        'is_heatwave': int(weather.get('is_heatwave', False)) if weather else 0,
        'is_rainy': int(weather.get('is_rainy', False)) if weather else 0,
        'price_vs_category_avg': batch.get('selling_price', 1) / (batch.get('category_avg_price') or batch.get('selling_price', 1) or 1),
    }

def format_for_xgb(features: dict) -> pd.DataFrame:
    # Ensure consistent column ordering for XGBoost
    cols = [
        'days_until_expiry', 'quantity_remaining', 'avg_daily_velocity_7d',
        'avg_daily_velocity_30d', 'avg_daily_velocity_365d', 'velocity_vs_seasonal_baseline',
        'week_of_year', 'month_of_year', 'festival_proximity_days', 'festival_tier',
        'is_salary_week', 'is_weekend', 'current_temp_c', 'is_heatwave', 'is_rainy',
        'price_vs_category_avg'
    ]
    return pd.DataFrame([features])[cols]
