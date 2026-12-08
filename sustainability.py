from typing import List, Dict, Any
import json
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models import CarbonReport, TravelHistory

def update_carbon_savings(user_id: int, distance_km: float, travel_mode: str, db: Session) -> CarbonReport:
    """
    Calculate carbon and fuel savings.
    """
    # 120g/km is standard car emission.
    # Metro saves 90g/km compared to driving.
    # Rideshare (assumed splitting with 2 people) saves 60g/km.
    # Bike saves 40g/km compared to car.
    # Walking saves 120g/km.
    
    co2_saved = 0.0
    fuel_saved = 0.0 # liters (assuming 12 km per liter average for a car -> 0.083 L/km)
    
    mode_lower = travel_mode.lower()
    if "metro" in mode_lower:
        co2_saved = distance_km * 0.09
        fuel_saved = distance_km * 0.08
    elif "rideshare" in mode_lower or "share" in mode_lower:
        co2_saved = distance_km * 0.06
        fuel_saved = distance_km * 0.04
    elif "walking" in mode_lower or "walk" in mode_lower or "bike" in mode_lower:
        if "walk" in mode_lower:
            co2_saved = distance_km * 0.12
            fuel_saved = distance_km * 0.08
        else: # Bike
            co2_saved = distance_km * 0.04
            fuel_saved = distance_km * 0.03
            
    # Fetch or create carbon report
    report = db.query(CarbonReport).filter(CarbonReport.user_id == user_id).first()
    if not report:
        report = CarbonReport(user_id=user_id, fuel_saved_liters=0.0, co2_saved_kg=0.0, eco_score=50)
        db.add(report)
        db.flush()
        
    report.fuel_saved_liters = round(report.fuel_saved_liters + fuel_saved, 2)
    report.co2_saved_kg = round(report.co2_saved_kg + co2_saved, 2)
    
    # Calculate Eco Score (up to 100 based on green rides/distance)
    total_travels = db.query(func.count(TravelHistory.id)).filter(TravelHistory.user_id == user_id).scalar() or 1
    green_travels = db.query(func.count(TravelHistory.id)).filter(
        TravelHistory.user_id == user_id, 
        TravelHistory.travel_mode.in_(["Metro", "RideShare", "Walking", "Bike"])
    ).scalar() or 0
    
    report.eco_score = min(100, int((green_travels / total_travels) * 100))
    
    # Check for badges
    badges = []
    if report.co2_saved_kg > 10.0:
        badges.append("Eco Traveler")
    if green_travels >= 10:
        badges.append("Green Commuter")
    
    # Count rideshare specifically
    rideshare_count = db.query(func.count(TravelHistory.id)).filter(
        TravelHistory.user_id == user_id,
        TravelHistory.travel_mode == "RideShare"
    ).scalar() or 0
    if rideshare_count >= 5:
        badges.append("RideShare Champion")
        
    report.badges_json = json.dumps(badges)
    db.commit()
    return report
