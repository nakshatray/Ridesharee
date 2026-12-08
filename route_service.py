import os
import httpx
import math
from typing import Dict, Any, List
from pathlib import Path
from dotenv import load_dotenv

# Load env variables from backend/.env relative to this file
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    # Haversine formula
    R = 6371.0  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def simulate_route_coords(lat1: float, lon1: float, lat2: float, lon2: float, steps: int = 15) -> List[List[float]]:
    """
    Simulate coordinate points for a realistic route by adding a curved path
    instead of a straight line, representing road layouts.
    """
    coords = []
    mid_lat = (lat1 + lat2) / 2.0
    mid_lng = (lon1 + lon2) / 2.0
    offset_lat = (lon2 - lon1) * 0.15
    offset_lng = -(lat2 - lat1) * 0.15
    
    control_lat = mid_lat + offset_lat
    control_lng = mid_lng + offset_lng
    
    for i in range(steps + 1):
        t = i / steps
        lat = (1 - t)**2 * lat1 + 2 * (1 - t) * t * control_lat + t**2 * lat2
        lng = (1 - t)**2 * lon1 + 2 * (1 - t) * t * control_lng + t**2 * lon2
        coords.append([lat, lng])
    return coords

def decode_polyline6(encoded: str) -> List[List[float]]:
    """Decode a Google-style encoded polyline string with 6 decimal precision (precision used by ORS)."""
    coords = []
    index = 0
    len_encoded = len(encoded)
    lat = 0
    lng = 0

    try:
        while index < len_encoded:
            # Decode latitude
            shift = 0
            result = 0
            while True:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1f) << shift
                shift += 5
                if not (b & 0x20):
                    break
            dlat = ~(result >> 1) if (result & 1) else (result >> 1)
            lat += dlat

            # Decode longitude
            shift = 0
            result = 0
            while True:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1f) << shift
                shift += 5
                if not (b & 0x20):
                    break
            dlng = ~(result >> 1) if (result & 1) else (result >> 1)
            lng += dlng

            # OpenRouteService uses 6 decimal places (1e6) for precision
            coords.append([lat / 1e6, lng / 1e6])
    except Exception:
        pass
    return coords

def get_route_details_from_ors(source_lat: float, source_lng: float, dest_lat: float, dest_lng: float) -> Dict[str, Any]:
    """
    Fetch route geometry (coordinates in [lat, lng]), distance (km), and duration (mins) from OpenRouteService.
    If it fails, fall back to high-fidelity simulated routes.
    """
    base_dist = calculate_distance(source_lat, source_lng, dest_lat, dest_lng)
    
    # High-fidelity simulated fallbacks
    distance_km = base_dist * 1.25
    duration_mins = distance_km * 2.5
    geometry = simulate_route_coords(source_lat, source_lng, dest_lat, dest_lng)
    routing_status = "Estimated route generated."
    
    api_key = os.getenv("OPENROUTE_API_KEY", "")
    if api_key:
        try:
            url = "https://api.openrouteservice.org/v2/directions/driving-car"
            headers = {
                "Accept": "application/json, application/geo+json; charset=utf-8",
                "Authorization": api_key,
                "Content-Type": "application/json; charset=utf-8"
            }
            body = {
                "coordinates": [[source_lng, source_lat], [dest_lng, dest_lat]]
            }
            response = httpx.post(url, json=body, headers=headers, timeout=5.0)
            if response.status_code == 200:
                data = response.json()
                
                # Check for either 'routes' (standard JSON) or 'features' (GeoJSON) formats
                if "routes" in data:
                    feature = data["routes"][0]
                    summary = feature.get("summary", {})
                    distance_km = summary.get("distance", distance_km * 1000.0) / 1000.0
                    duration_mins = summary.get("duration", duration_mins * 60.0) / 60.0
                    
                    geometry_data = feature.get("geometry")
                    if isinstance(geometry_data, str):
                        geometry = decode_polyline6(geometry_data)
                    elif isinstance(geometry_data, dict):
                        coords = geometry_data.get("coordinates", [])
                        geometry = [[pt[1], pt[0]] for pt in coords]
                    elif isinstance(geometry_data, list):
                        geometry = [[pt[1], pt[0]] for pt in geometry_data]
                    else:
                        geometry = simulate_route_coords(source_lat, source_lng, dest_lat, dest_lng)
                        
                elif "features" in data:
                    feature = data["features"][0]
                    properties = feature.get("properties", {})
                    summary = properties.get("summary", {})
                    distance_km = summary.get("distance", distance_km * 1000.0) / 1000.0
                    duration_mins = summary.get("duration", duration_mins * 60.0) / 60.0
                    
                    geometry_data = feature.get("geometry", {})
                    if isinstance(geometry_data, dict):
                        coords = geometry_data.get("coordinates", [])
                        geometry = [[pt[1], pt[0]] for pt in coords]
                    else:
                        geometry = simulate_route_coords(source_lat, source_lng, dest_lat, dest_lng)
                else:
                    geometry = simulate_route_coords(source_lat, source_lng, dest_lat, dest_lng)

                routing_status = "OpenRouteService route fetched."
                print(f"[RouteService] OpenRouteService API success. Distance: {distance_km} km.")
            else:
                print(f"[RouteService] OpenRouteService API error {response.status_code}: {response.text}")
        except Exception as e:
            print(f"[RouteService] OpenRouteService API failed: {e}. Falling back to simulations.")
            
    return {
        "coordinates": geometry,
        "distance_km": round(distance_km, 2),
        "duration_mins": round(duration_mins, 1),
        "routing_status": routing_status
    }

def get_optimized_routes(source_lat: float, source_lng: float, dest_lat: float, dest_lng: float, weather_data: Dict[str, Any]) -> List[Dict[str, Any]]:
    # Call the ORS integration directly
    route_details = get_route_details_from_ors(source_lat, source_lng, dest_lat, dest_lng)
    
    route_coords = route_details["coordinates"]
    ors_distance_km = route_details["distance_km"]
    ors_duration_mins = route_details["duration_mins"]
    
    # Weather impact factor (0: none, 1: extreme warning)
    rain_prob = weather_data.get("rain_probability", 0.0)
    
    options = []
    
    # 1. Metro Option (Fastest & weather-independent in heavy rain)
    metro_dist = ors_distance_km * 1.05
    metro_time = (metro_dist / 40.0) * 60.0 + 5.0  # ~40km/h + 5 min wait
    metro_cost = 10.0 + metro_dist * 2.0
    metro_traffic = "None (Dedicated Track)"
    metro_weather = "None (Indoor)"
    metro_score = 90
    if rain_prob > 60.0:
        metro_score += 8
    
    options.append({
        "route_type": "Metro",
        "distance_km": round(metro_dist, 2),
        "duration_mins": round(metro_time, 1),
        "estimated_cost": round(metro_cost, 2),
        "weather_impact": metro_weather,
        "traffic_impact": metro_traffic,
        "smartmove_score": min(metro_score, 100),
        "description": "Board Line-1. Avoids traffic completely. Clean, air-conditioned, and electric.",
        "coordinates": route_coords
    })

    # 2. Bus Option
    bus_dist = ors_distance_km * 1.15
    bus_time = (bus_dist / 18.0) * 60.0 + 8.0
    bus_cost = 5.0 + bus_dist * 1.0
    bus_traffic = "High (Shared Lanes)"
    bus_weather = "Low (Sheltered)"
    bus_score = 75
    if rain_prob > 60:
        bus_score -= 5

    options.append({
        "route_type": "Bus",
        "distance_km": round(bus_dist, 2),
        "duration_mins": round(bus_time, 1),
        "estimated_cost": round(bus_cost, 2),
        "weather_impact": bus_weather,
        "traffic_impact": bus_traffic,
        "smartmove_score": bus_score,
        "description": "Route 402B. Most economical but prone to traffic signals.",
        "coordinates": route_coords
    })

    # 3. RideShare Option
    rs_dist = ors_distance_km
    rs_time = ors_duration_mins
    rs_cost = 15.0 + rs_dist * 4.0
    rs_traffic = "Medium (Car pooling lanes)"
    rs_weather = "None"
    rs_score = 88
    
    options.append({
        "route_type": "RideShare",
        "distance_km": round(rs_dist, 2),
        "duration_mins": round(rs_time, 1),
        "estimated_cost": round(rs_cost, 2),
        "weather_impact": rs_weather,
        "traffic_impact": rs_traffic,
        "smartmove_score": rs_score,
        "description": "Connect with active drivers nearby. Shared carbon footprints and costs.",
        "coordinates": route_coords
    })

    # 4. Cab Option
    cab_dist = ors_distance_km
    cab_time = ors_duration_mins
    cab_cost = 40.0 + cab_dist * 12.0
    cab_traffic = "High (Standard Route)"
    cab_weather = "None"
    cab_score = 65
    if rain_prob > 60:
        cab_score -= 10

    options.append({
        "route_type": "Cab",
        "distance_km": round(cab_dist, 2),
        "duration_mins": round(cab_time, 1),
        "estimated_cost": round(cab_cost, 2),
        "weather_impact": cab_weather,
        "traffic_impact": cab_traffic,
        "smartmove_score": cab_score,
        "description": "Standard door-to-door cab booking. High cost, private cabin.",
        "coordinates": route_coords
    })

    # 5. Bike Option
    bike_dist = ors_distance_km * 0.95
    bike_time = (bike_dist / 22.0) * 60.0
    bike_cost = bike_dist * 1.5
    bike_traffic = "Low (Filters through jams)"
    bike_weather = "High (Exposed)"
    bike_score = 82
    if rain_prob > 60:
        bike_score -= 40
        bike_weather = "Severe Danger (Heavy Rain)"

    options.append({
        "route_type": "Bike",
        "distance_km": round(bike_dist, 2),
        "duration_mins": round(bike_time, 1),
        "estimated_cost": round(bike_cost, 2),
        "weather_impact": bike_weather,
        "traffic_impact": bike_traffic,
        "smartmove_score": max(10, bike_score),
        "description": "Single rider motorbike. Fast and nimble, but fully exposed to weather.",
        "coordinates": route_coords
    })

    # 6. Car Option
    car_dist = ors_distance_km
    car_time = ors_duration_mins
    car_cost = car_dist * 8.0 + 10.0
    car_traffic = "High"
    car_weather = "None"
    car_score = 70
    
    options.append({
        "route_type": "Car",
        "distance_km": round(car_dist, 2),
        "duration_mins": round(car_time, 1),
        "estimated_cost": round(car_cost, 2),
        "weather_impact": car_weather,
        "traffic_impact": car_traffic,
        "smartmove_score": car_score,
        "description": "Drive your own vehicle. Freedom of timing but high stress and fuel spend.",
        "coordinates": route_coords
    })

    # 7. Walking Option
    walk_dist = ors_distance_km * 0.9
    walk_time = (walk_dist / 5.0) * 60.0
    walk_cost = 0.0
    walk_traffic = "None (Sidewalks)"
    walk_weather = "High (Exposed)"
    if walk_dist > 5.0:
        walk_score = 20
    else:
        walk_score = 80
        
    if rain_prob > 60:
        walk_score -= 30

    options.append({
        "route_type": "Walking",
        "distance_km": round(walk_dist, 2),
        "duration_mins": round(walk_time, 1),
        "estimated_cost": round(walk_cost, 2),
        "weather_impact": walk_weather,
        "traffic_impact": walk_traffic,
        "smartmove_score": max(5, walk_score),
        "description": "Zero emissions, healthy walking path. Best for micro-commutes.",
        "coordinates": route_coords
    })

    return options
