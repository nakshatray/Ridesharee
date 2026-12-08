import os
import httpx
from typing import Dict, Any, Optional
from pathlib import Path
from dotenv import load_dotenv

# Load env variables from backend/.env relative to this file
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")

def get_weather_forecast(lat: float, lng: float) -> Dict[str, Any]:
    """
    Fetch weather details from OpenWeather API or fall back to high-fidelity mocks.
    """
    if not OPENWEATHER_API_KEY:
        # Mock weather data based on geographic bounds or standard variations
        # If coordinates are around standard Indian regions or typical commute scenarios
        temp = 28.5
        condition = "Clear"
        rain_prob = 10.0
        alert_msg = None
        
        # Simulate rainy condition for specific areas if needed for testing
        if (lat + lng) % 2 > 1.2:
            temp = 22.0
            condition = "Heavy Rain"
            rain_prob = 85.0
            alert_msg = "Yellow Alert: Heavy downpour expected. Commuters should avoid bike routes and choose Metro/Cab."
        elif (lat + lng) % 2 < 0.4:
            temp = 32.2
            condition = "Scattered Clouds"
            rain_prob = 30.0
            alert_msg = "Minor warning: Scattered clouds. High humidity. Carry an umbrella."

        return {
            "temp": temp,
            "condition": condition,
            "rain_probability": rain_prob,
            "alert_message": alert_msg
        }

    try:
        # Call OpenWeather API (One Call or Current Weather + Forecast)
        url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lng}&appid={OPENWEATHER_API_KEY}&units=metric"
        response = httpx.get(url, timeout=5.0)
        if response.status_code == 200:
            data = response.json()
            weather = data.get("weather", [{}])[0]
            condition = weather.get("main", "Clear")
            desc = weather.get("description", "clear sky")
            temp = data.get("main", {}).get("temp", 25.0)
            
            # Simple heuristic for rain probability based on condition
            rain_prob = 0.0
            if "rain" in desc.lower() or "drizzle" in desc.lower():
                rain_prob = 80.0
            elif "cloud" in desc.lower():
                rain_prob = 25.0
                
            alert_msg = None
            if rain_prob > 50.0:
                alert_msg = f"Alert: {condition} expected. Roads may be slippery. Commute safely!"

            return {
                "temp": temp,
                "condition": condition,
                "rain_probability": rain_prob,
                "alert_message": alert_msg
            }
    except Exception as e:
        print(f"[WeatherService] OpenWeather API failed: {e}. Falling back to mocks.")
        
    return {
        "temp": 26.0,
        "condition": "Cloudy",
        "rain_probability": 40.0,
        "alert_message": "Scattered showers predicted. Drive carefully."
    }
