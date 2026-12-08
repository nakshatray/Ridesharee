import os
import logging
import requests
from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.models import Vehicle, SavedVehicle, VehicleSearchHistory, UserPreference

logger = logging.getLogger("smartmove")

PIXABAY_API_KEY = os.getenv("PIXABAY_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

DEFAULT_VEHICLE_IMAGE = "https://images.pixabay.com/photo/2012/05/29/00/43/car-49278_1280.jpg"


# ─── Pixabay Image Fetching ───────────────────────────────────────────────────

def fetch_pixabay_image(keyword: str) -> Optional[str]:
    """Fetch the best matching image from Pixabay for a given keyword."""
    if not PIXABAY_API_KEY:
        return None
    try:
        url = "https://pixabay.com/api/"
        params = {
            "key": PIXABAY_API_KEY,
            "q": keyword,
            "image_type": "photo",
            "category": "transportation",
            "per_page": 5,
            "safesearch": "true",
            "order": "popular"
        }
        resp = requests.get(url, params=params, timeout=8)
        if resp.status_code == 200:
            data = resp.json()
            hits = data.get("hits", [])
            if hits:
                # Use previewURL (cdn.pixabay.com) — it's a direct CDN link that works
                # in browser <img> tags without hotlink protection.
                # Replace _150.jpg with _640.jpg for a higher-resolution image.
                preview = hits[0].get("previewURL", "")
                if preview:
                    return preview.replace("_150.jpg", "_640.jpg")
                # Fallback: try webformatURL (may fail in browser due to hotlink protection)
                return hits[0].get("webformatURL") or hits[0].get("largeImageURL")
    except Exception as e:
        logger.warning(f"[Pixabay] Failed to fetch image for '{keyword}': {e}")
    return None


def get_or_fetch_image(db: Session, vehicle: Vehicle) -> str:
    """Return cached image_url from DB. If missing, call Pixabay and cache result."""
    if vehicle.image_url:
        return vehicle.image_url

    keyword = vehicle.image_keyword or f"{vehicle.brand} {vehicle.model}"
    image_url = fetch_pixabay_image(keyword)

    if not image_url:
        # Try broader search
        image_url = fetch_pixabay_image(f"{vehicle.brand} {vehicle.vehicle_type}")

    if not image_url:
        image_url = DEFAULT_VEHICLE_IMAGE

    # Cache in DB
    try:
        vehicle.image_url = image_url
        db.commit()
    except Exception as e:
        logger.warning(f"[DB] Failed to cache image URL for vehicle {vehicle.vehicle_id}: {e}")
        db.rollback()

    return image_url


# ─── Gemini AI Integration ────────────────────────────────────────────────────

def call_gemini(prompt: str) -> str:
    """Call Gemini AI API and return the text response."""
    if not GEMINI_API_KEY:
        return "AI recommendation unavailable."
    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 512
            }
        }
        resp = requests.post(url, json=payload, timeout=20)
        if resp.status_code == 200:
            data = resp.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return parts[0].get("text", "").strip()
    except Exception as e:
        logger.warning(f"[Gemini] API call failed: {e}")
    return "AI recommendation currently unavailable."


def generate_local_vehicle_recommendation(vehicle: Vehicle) -> str:
    """Generates a dynamic, high-quality, professional recommendation blurb when Gemini is unavailable."""
    brand = vehicle.brand
    model = vehicle.model
    variant = f" ({vehicle.variant})" if vehicle.variant else ""
    v_type = (vehicle.vehicle_type or "vehicle").lower()
    fuel = (vehicle.fuel_type or "").lower()
    price_lakh = vehicle.ex_showroom_price / 100000.0
    
    # Determine unit
    unit = "km/charge" if fuel == "electric" else "kmpl"
    
    # Category advice
    cat_advice = ""
    ideal_for = ""
    
    if "electric" in fuel or "ev" in v_type or "ev" in model.lower():
        cat_advice = f"With its zero-emission powertrain and impressive {vehicle.mileage} {unit} range, it ensures extremely low running costs and a smooth, silent ride."
        ideal_for = "ideal for eco-conscious city commuters looking to shield themselves from rising fuel prices."
    elif "bike" in v_type or "scooter" in v_type:
        cat_advice = f"Offering an excellent mileage of {vehicle.mileage} {unit} and high maneuverability, it makes daily traffic runs effortless and highly economical."
        ideal_for = "perfect for daily commuters seeking a nimble, low-maintenance ride for city streets."
    elif "suv" in v_type:
        cat_advice = f"With a commanding road presence, a spacious cabin, and {vehicle.ground_clearance or 180}mm ground clearance, it is well-suited for both city commutes and weekend highway getaways."
        ideal_for = "ideal for families requiring a robust, comfortable, and versatile vehicle for varied road conditions."
    else: # Sedan, Hatchback, standard cars
        cat_advice = f"It packs a solid {vehicle.engine or 'refined'} engine returning a commendable {vehicle.mileage} {unit}, delivering a balanced, comfortable, and stable driving experience."
        ideal_for = "great for city drivers and highway travellers seeking a dependable, comfortable, and well-rounded cruiser."

    # Price context
    price_context = ""
    if price_lakh < 5.0:
        price_context = f"At a highly attractive price of ₹{price_lakh:.2f} Lakh, it offers outstanding value for money and a very low entry barrier."
    elif price_lakh > 15.0:
        price_context = f"Priced at ₹{price_lakh:.2f} Lakh, it sits in a premium segment, justifying its tag with superior specifications, features, and power."
    else:
        price_context = f"Priced competitively at ₹{price_lakh:.2f} Lakh, it represents a sweet spot between affordability, performance, and modern features."

    recommendation = f"The {brand} {model}{variant} is a standout option in the {v_type} segment. {price_context} {cat_advice} This model is {ideal_for}"
    return recommendation


def generate_local_comparison(v1: Vehicle, v2: Vehicle) -> str:
    """Generates a structured, high-quality side-by-side comparison report when Gemini is unavailable."""
    unit1 = "km/charge" if (v1.fuel_type or "").lower() == "electric" else "kmpl"
    unit2 = "km/charge" if (v2.fuel_type or "").lower() == "electric" else "kmpl"
    
    price1_l = v1.ex_showroom_price / 100000.0
    price2_l = v2.ex_showroom_price / 100000.0
    
    # 1. Performance Comparison
    perf1 = f"{v1.brand} {v1.model} features a {v1.engine or 'electric motor'}"
    if v1.power:
        perf1 += f" generating {v1.power}"
    if v1.torque:
        perf1 += f" and {v1.torque} torque"
        
    perf2 = f"{v2.brand} {v2.model} features a {v2.engine or 'electric motor'}"
    if v2.power:
        perf2 += f" generating {v2.power}"
    if v2.torque:
        perf2 += f" and {v2.torque} torque"
        
    # 2. Fuel Economy / Mileage
    mil_diff = abs(v1.mileage - v2.mileage)
    if v1.mileage > v2.mileage:
        mil_verdict = f"The {v1.brand} {v1.model} is more efficient, offering {v1.mileage} {unit1} compared to {v2.brand}'s {v2.mileage} {unit2} (a difference of {mil_diff:.1f})."
    elif v2.mileage > v1.mileage:
        mil_verdict = f"The {v2.brand} {v2.model} takes the lead in efficiency, returning {v2.mileage} {unit2} over {v1.brand}'s {v1.mileage} {unit1} (a difference of {mil_diff:.1f})."
    else:
        mil_verdict = f"Both vehicles are evenly matched in fuel economy, returning {v1.mileage} {unit1}."

    # 3. Value for Money
    price_diff = abs(price1_l - price2_l)
    if price1_l < price2_l:
        price_verdict = f"At ₹{price1_l:.2f} Lakh, the {v1.brand} {v1.model} is more budget-friendly than the {v2.brand} {v2.model} (₹{price2_l:.2f} Lakh), saving you around ₹{price_diff:.2f} Lakh upfront."
    elif price2_l < price1_l:
        price_verdict = f"The {v2.brand} {v2.model} is the more affordable option at ₹{price2_l:.2f} Lakh compared to the {v1.brand} {v1.model} (₹{price1_l:.2f} Lakh), a difference of ₹{price_diff:.2f} Lakh."
    else:
        price_verdict = f"Both vehicles are priced identically at ₹{price1_l:.2f} Lakh ex-showroom."

    # 4. Features & Practicality
    feat_v1 = []
    if v1.ground_clearance:
        feat_v1.append(f"{v1.ground_clearance}mm ground clearance")
    if v1.safety_features:
        feat_v1.append(v1.safety_features)
    feat_v1_str = f"It offers " + ", ".join(feat_v1) if feat_v1 else "It comes with standard equipment."

    feat_v2 = []
    if v2.ground_clearance:
        feat_v2.append(f"{v2.ground_clearance}mm ground clearance")
    if v2.safety_features:
        feat_v2.append(v2.safety_features)
    feat_v2_str = f"It offers " + ", ".join(feat_v2) if feat_v2 else "It comes with standard equipment."

    # 5. Verdict
    better_mil = v1 if v1.mileage >= v2.mileage else v2
    cheaper = v1 if v1.ex_showroom_price <= v2.ex_showroom_price else v2
    
    verdict = f"Choose the **{cheaper.brand} {cheaper.model}** if upfront cost and value are your main priorities. If you are looking for high running-cost efficiency, the **{better_mil.brand} {better_mil.model}** (returning {better_mil.mileage} {unit1}) is highly recommended for daily driving."

    report = f"""### Performance & Specs
- **{v1.brand} {v1.model}**: {perf1}.
- **{v2.brand} {v2.model}**: {perf2}.

### Fuel Economy & Efficiency
{mil_verdict}

### Value for Money
{price_verdict}

### Comfort & Features
- **{v1.brand}**: {feat_v1_str}
- **{v2.brand}**: {feat_v2_str}

### Verdict
{verdict}"""
    return report


def generate_local_market_advisory(pref: Optional[UserPreference], saved: List[SavedVehicle]) -> str:
    """Generates a personalized market advisory report when Gemini is unavailable."""
    if not pref and not saved:
        return "To receive custom buying advice, please configure your preferences using the 'Preferences' button or bookmark vehicles by clicking the heart icon on search results."
        
    intro = "Here is your custom ownership advisory report based on your preferences and saved list:\n\n"
    
    # Check preferences
    pref_details = []
    daily_dist = 0
    if pref:
        daily_dist = pref.daily_distance or 0
        if pref.preferred_vehicle_type:
            pref_details.append(f"a {pref.preferred_vehicle_type}")
        if pref.preferred_budget:
            pref_details.append(f"budget under ₹{(pref.preferred_budget/100000):.1f} Lakh")
        if pref.preferred_fuel:
            pref_details.append(f"{pref.preferred_fuel} fuel")
            
    pref_str = f"You are looking for " + " and ".join(pref_details) if pref_details else "You have saved vehicles to your shortlist."
    
    # Saved vehicles matching
    align_str = ""
    if saved:
        match_count = 0
        for sv in saved:
            v = sv.vehicle
            if not v:
                continue
            # check alignment
            is_aligned = True
            if pref:
                if pref.preferred_vehicle_type and pref.preferred_vehicle_type.lower() not in v.vehicle_type.lower():
                    is_aligned = False
                if pref.preferred_budget and v.ex_showroom_price > pref.preferred_budget:
                    is_aligned = False
                if pref.preferred_fuel and pref.preferred_fuel.lower() != v.fuel_type.lower():
                    is_aligned = False
            if is_aligned:
                match_count += 1
        
        if match_count == len(saved):
            align_str = "Your short-listed vehicles align perfectly with your stated preferences, staying within budget and fuel choices."
        elif match_count > 0:
            align_str = f"Some of your saved vehicles ({match_count}/{len(saved)}) align with your settings, while others are external choices to consider."
        else:
            align_str = "Your saved vehicles deviate from your saved search preferences. Make sure to double-check their fuel types and showroom pricing."
    else:
        align_str = "Bookmark vehicles to see if they match your commute preferences."

    # Running cost estimation
    running_cost_str = ""
    if daily_dist > 0:
        # monthly commute
        monthly_km = daily_dist * 30
        # fuel cost assumptions
        fuel_type = "Petrol"
        if pref and pref.preferred_fuel:
            fuel_type = pref.preferred_fuel
        elif saved:
            fuel_type = saved[0].vehicle.fuel_type
            
        mileage = 15.0 # default car mileage
        if pref and pref.preferred_mileage:
            mileage = pref.preferred_mileage
        elif saved:
            mileage = saved[0].vehicle.mileage or 15.0
            
        cost_per_km = 0.0
        if fuel_type.lower() == "electric":
            cost_per_km = 1.0
        elif fuel_type.lower() == "diesel":
            cost_per_km = 90.0 / mileage
        elif fuel_type.lower() == "cng":
            cost_per_km = 75.0 / mileage
        else:
            cost_per_km = 100.0 / mileage
            
        monthly_cost = cost_per_km * monthly_km
        running_cost_str = f"With a daily commute of {daily_dist} km (~{monthly_km} km/month), your estimated monthly running cost using {fuel_type} (averaging {mileage} economy) will be around ₹{monthly_cost:,.0f}."
    else:
        running_cost_str = "Specify your daily commute distance in 'Preferences' to calculate your monthly running cost."

    # Recommendation
    recommend = ""
    if daily_dist >= 50:
        recommend = "Given your high commute mileage (50+ km daily), transitioning to an Electric Vehicle (EV) is strongly recommended. The fuel savings will offset any premium purchase price in less than 2 years."
    else:
        recommend = "For shorter daily drives, petrol or hybrid options remain excellent, hassle-free choices for reliability and convenience."

    return f"{intro}{pref_str}. {align_str} {running_cost_str} {recommend}"


def get_ai_vehicle_recommendation(vehicle: Vehicle) -> str:
    """Generate a short AI recommendation blurb for a vehicle card."""
    prompt = f"""You are a smart vehicle advisor for Indian customers.
Give a 2-3 sentence recommendation for the {vehicle.brand} {vehicle.model} {vehicle.variant or ''}.
Key specs: {vehicle.engine or 'N/A'} engine, {vehicle.mileage or 'N/A'} km/l mileage, 
₹{vehicle.ex_showroom_price:,.0f} ex-showroom price, {vehicle.fuel_type} fuel.
Be concise, helpful and mention who this vehicle is ideal for. No bullet points."""
    res = call_gemini(prompt)
    if "unavailable" in res.lower() or res.strip() == "":
        return generate_local_vehicle_recommendation(vehicle)
    return res


def get_ai_comparison(v1: Vehicle, v2: Vehicle) -> str:
    """Generate a detailed Gemini AI comparison between two vehicles."""
    prompt = f"""You are TravelTwin AI, an expert vehicle comparison advisor for Indian customers.
Compare these two vehicles in detail:

Vehicle 1: {v1.brand} {v1.model} {v1.variant or ''}
- Price: ₹{v1.ex_showroom_price:,.0f} ex-showroom
- Engine: {v1.engine or 'N/A'}, Power: {v1.power or 'N/A'}, Torque: {v1.torque or 'N/A'}
- Mileage: {v1.mileage or 'N/A'} kmpl, Fuel: {v1.fuel_type}
- Body: {v1.body_type or 'N/A'}, Transmission: {v1.transmission or 'N/A'}
- Weight: {v1.weight or 'N/A'} kg, Ground Clearance: {v1.ground_clearance or 'N/A'} mm

Vehicle 2: {v2.brand} {v2.model} {v2.variant or ''}
- Price: ₹{v2.ex_showroom_price:,.0f} ex-showroom
- Engine: {v2.engine or 'N/A'}, Power: {v2.power or 'N/A'}, Torque: {v2.torque or 'N/A'}
- Mileage: {v2.mileage or 'N/A'} kmpl, Fuel: {v2.fuel_type}
- Body: {v2.body_type or 'N/A'}, Transmission: {v2.transmission or 'N/A'}
- Weight: {v2.weight or 'N/A'} kg, Ground Clearance: {v2.ground_clearance or 'N/A'} mm

Provide a structured comparison covering: Performance, Fuel Economy, Value for Money, Comfort & Features, and a final Verdict. 
Format with clear sections. Keep response under 400 words."""
    res = call_gemini(prompt)
    if "unavailable" in res.lower() or res.strip() == "":
        return generate_local_comparison(v1, v2)
    return res


# ─── Vehicle Search ───────────────────────────────────────────────────────────

def search_vehicles(db: Session, filters: dict) -> List[Vehicle]:
    """Perform filtered SQL search on vehicles table."""
    query = db.query(Vehicle)

    if filters.get("vehicle_type"):
        query = query.filter(Vehicle.vehicle_type == filters["vehicle_type"])

    if filters.get("brand"):
        query = query.filter(Vehicle.brand == filters["brand"])

    if filters.get("fuel"):
        query = query.filter(Vehicle.fuel_type == filters["fuel"])

    if filters.get("transmission"):
        query = query.filter(Vehicle.transmission == filters["transmission"])

    if filters.get("body_type"):
        query = query.filter(Vehicle.body_type == filters["body_type"])

    if filters.get("model_name"):
        query = query.filter(
            or_(
                Vehicle.model.ilike(f"%{filters['model_name']}%"),
                Vehicle.brand.ilike(f"%{filters['model_name']}%"),
                Vehicle.variant.ilike(f"%{filters['model_name']}%")
            )
        )

    # Budget filtering
    budget_max = filters.get("budget") or filters.get("budget_max")
    budget_min = filters.get("budget_min")
    if budget_max:
        query = query.filter(Vehicle.ex_showroom_price <= float(budget_max))
    if budget_min:
        query = query.filter(Vehicle.ex_showroom_price >= float(budget_min))

    # Mileage filter
    if filters.get("mileage"):
        query = query.filter(Vehicle.mileage >= float(filters["mileage"]))

    # Sorting
    sort_by = filters.get("sort_by", "price_asc")
    if sort_by == "price_asc":
        query = query.order_by(Vehicle.ex_showroom_price.asc())
    elif sort_by == "price_desc":
        query = query.order_by(Vehicle.ex_showroom_price.desc())
    elif sort_by == "mileage_desc":
        query = query.order_by(Vehicle.mileage.desc())
    elif sort_by == "newest":
        query = query.order_by(Vehicle.created_at.desc())
    else:
        query = query.order_by(Vehicle.ex_showroom_price.asc())

    return query.limit(50).all()


def get_init_data(db: Session) -> dict:
    """Return all distinct filter values from the vehicles table."""
    try:
        from sqlalchemy import distinct, func as sa_func

        types = [r[0] for r in db.query(distinct(Vehicle.vehicle_type)).filter(Vehicle.vehicle_type != None).all()]
        fuels = [r[0] for r in db.query(distinct(Vehicle.fuel_type)).filter(Vehicle.fuel_type != None).all()]
        bodies = [r[0] for r in db.query(distinct(Vehicle.body_type)).filter(Vehicle.body_type != None).all()]
        transmissions = [r[0] for r in db.query(distinct(Vehicle.transmission)).filter(Vehicle.transmission != None).all()]
        brands = [r[0] for r in db.query(distinct(Vehicle.brand)).filter(Vehicle.brand != None).order_by(Vehicle.brand).all()]

        price_range = db.query(
            sa_func.min(Vehicle.ex_showroom_price),
            sa_func.max(Vehicle.ex_showroom_price)
        ).first()

        min_price = price_range[0] or 0
        max_price = price_range[1] or 5000000

        return {
            "vehicle_types": sorted([t for t in types if t]),
            "fuel_types": sorted([f for f in fuels if f]),
            "body_types": sorted([b for b in bodies if b]),
            "transmission_types": sorted([t for t in transmissions if t]),
            "brands": [b for b in brands if b],
            "mileage_options": [40, 50, 60, 70, 80],
            "min_price": min_price,
            "max_price": max_price
        }
    except Exception as e:
        logger.error(f"[TravelTwin] get_init_data error: {e}")
        return {
            "vehicle_types": ["Bike", "Car", "Scooter", "EV Bike", "EV Car", "SUV"],
            "fuel_types": ["Petrol", "Diesel", "Electric", "Hybrid", "CNG"],
            "body_types": ["Sports", "Cruiser", "SUV", "Sedan", "Hatchback", "Luxury"],
            "transmission_types": ["Manual", "Automatic", "CVT"],
            "brands": [],
            "mileage_options": [40, 50, 60, 70, 80],
            "min_price": 50000,
            "max_price": 5000000
        }


def record_search_history(db: Session, user_id: int, filters: dict):
    """Store search in vehicle_search_history table."""
    try:
        entry = VehicleSearchHistory(
            user_id=user_id,
            vehicle_type=filters.get("vehicle_type"),
            budget=filters.get("budget") or filters.get("budget_max"),
            fuel_type=filters.get("fuel"),
            mileage=filters.get("mileage"),
            body_type=filters.get("body_type"),
            model_name=filters.get("model_name")
        )
        db.add(entry)
        db.commit()
    except Exception as e:
        logger.warning(f"[TravelTwin] Failed to record search history: {e}")
        db.rollback()


def is_vehicle_saved(db: Session, user_id: int, vehicle_id: int) -> bool:
    """Check if a vehicle is already saved by the user."""
    return db.query(SavedVehicle).filter(
        SavedVehicle.user_id == user_id,
        SavedVehicle.vehicle_id == vehicle_id
    ).first() is not None


def get_market_advisory(db: Session, user_id: int) -> str:
    """Generate a personalized AI advisor report based on the user's preferences and saved vehicles."""
    pref = db.query(UserPreference).filter(UserPreference.user_id == user_id).first()
    saved = db.query(SavedVehicle).filter(SavedVehicle.user_id == user_id).all()
    
    saved_desc = []
    for sv in saved:
        v = sv.vehicle
        if v:
            saved_desc.append(f"{v.brand} {v.model} ({v.fuel_type}, Price: Rs. {v.ex_showroom_price})")
            
    pref_desc = []
    daily_dist = 0
    if pref:
        daily_dist = pref.daily_distance or 0
        if pref.preferred_vehicle_type:
            pref_desc.append(f"Type: {pref.preferred_vehicle_type}")
        if pref.preferred_budget:
            pref_desc.append(f"Budget Max: Rs. {pref.preferred_budget}")
        if pref.preferred_fuel:
            pref_desc.append(f"Fuel: {pref.preferred_fuel}")
        if pref.preferred_mileage:
            pref_desc.append(f"Min Mileage: {pref.preferred_mileage}")
        if pref.daily_distance:
            pref_desc.append(f"Daily Commute: {pref.daily_distance} km")
            
    if not pref_desc and not saved_desc:
        prompt = """You are TravelTwin AI, a smart automotive advisor for Indian customers.
Provide a concise 3-4 sentence general advisory on choosing a vehicle in India.
Discuss factors like Petrol vs Diesel vs Electric, total ownership cost (EMI, insurance, maintenance), 
and recommend how to choose between daily commuter bikes/scooters and family SUVs. Keep it professional and engaging."""
    else:
        prompt = f"""You are TravelTwin AI, a smart automotive advisor for Indian customers.
Analyze this user's preferences and saved list to compile a personalized buying advisor report.

User Preferences:
{', '.join(pref_desc) if pref_desc else 'None configured'}

User Saved Vehicles:
{', '.join(saved_desc) if saved_desc else 'None bookmarked'}

Provide a 3-4 sentence executive advisory report:
1. Explain if their saved vehicles align well with their stated preferences (fuel efficiency, budget, type).
2. Calculate/estimate approximate monthly running cost if they commute {daily_dist} km daily (assuming average fuel rates in India: Petrol @ Rs 100/L, Diesel @ Rs 90/L, Electric charging @ Rs 10/unit).
3. Offer a clear recommendation on what they should do next (e.g. choose EV for high commute distance, or which model to prioritize).
Keep it conversational, professional, and do not use bullet points."""

    res = call_gemini(prompt)
    if "unavailable" in res.lower() or res.strip() == "":
        return generate_local_market_advisory(pref, saved)
    return res
