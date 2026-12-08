import os
from google import genai
from typing import Dict, Any, List
from pathlib import Path
from dotenv import load_dotenv

# Load env variables from backend/.env relative to this file
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

client = None
if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)

MODEL = "gemini-2.0-flash-lite"

def generate_recommendations(user_profile: Dict[str, Any], route_history: List[Dict[str, Any]], trust_score: int) -> List[Dict[str, Any]]:
    """
    Generate proactive suggestions for the central recommendation engine.
    """
    # Fallback/Default AI Recommendations matching requirements
    suggestions = [
        {
            "title": "Frequent Commute Detected",
            "recommendation_text": "We noticed you travel to College around 8:30 AM frequently. Would you like to schedule this as a daily RideShare or recurring route?",
            "rec_type": "route"
        },
        {
            "title": "Carbon Champion Potential",
            "recommendation_text": "By shifting just 2 trips per week from standard Cabs to Metro or RideShares, you could save 12 kg of CO2 emissions and 300 INR monthly.",
            "rec_type": "savings"
        },
        {
            "title": "Safety Guardian Alert",
            "recommendation_text": "Your trust score is at 85! Maintaining this high score unlocks a 'Verified Commuter' badge and increases matching priority by 15%.",
            "rec_type": "tip"
        }
    ]

    if not client:
        return suggestions

    try:
        prompt = f"""
        You are the SmartMove AI Central Recommendation Engine.
        Generate 3 highly personalized, brief transportation suggestions for a user.
        User Profile: {user_profile}
        Recent Routes Search History: {route_history}
        Trust Score: {trust_score}
        
        Provide suggestions in JSON list format matching these keys:
        - "title" (short title)
        - "recommendation_text" (1-2 sentences of actionable advice)
        - "rec_type" ('route', 'savings', 'rideshare', 'vehicle', 'tip')
        Return ONLY valid raw JSON array of objects. No markdown wrappers.
        """
        response = client.models.generate_content(model=MODEL, contents=prompt)
        text = response.text.strip()
        # Simple JSON parser fallback if Gemini returns markdown tags
        if text.startswith("```json"):
            text = text.split("```json")[1].split("```")[0].strip()
        elif text.startswith("```"):
            text = text.split("```")[1].split("```")[0].strip()
            
        import json
        return json.loads(text)
    except Exception as e:
        print(f"[GeminiService] Failed to generate central recommendations: {e}. Using mocks.")
        return suggestions

def get_traveltwin_advisory(inputs: Dict[str, Any], costs: List[Dict[str, Any]], comparisons: List[Dict[str, Any]]) -> str:
    """
    Generate Gemini explanations for vehicle ownership simulator.
    """
    default_response = (
        "Based on your monthly income of INR {income} and daily commute of {dist}km:\n\n"
        "1. **Public Transit vs Bike**: Shifting to a Bike saves you roughly 1.5 hours of transit waiting daily, "
        "but increases monthly expenses by 1,200 INR (due to EMI and maintenance).\n"
        "2. **Car vs EV**: Owning an EV offers the lowest per-kilometer operational cost. While the upfront EMI is 25% higher, "
        "you recover the premium in 2.5 years due to massive fuel savings.\n"
        "3. **RideSharing vs Ownership**: If you do not want the hassle of insurance, maintenance, and registration, "
        "RideSharing remains the best value. However, if your daily distance exceeds 30 km, purchasing a Bike is more cost-effective."
    ).format(income=inputs.get("monthly_income", 50000), dist=inputs.get("daily_distance", 20))

    if not client:
        return default_response

    try:
        prompt = f"""
        You are the SmartMove TravelTwin Advisor.
        Analyze the vehicle ownership simulation inputs and cost calculations:
        Simulation Inputs: {inputs}
        Calculated Ownership Costs: {costs}
        Comparisons of modes: {comparisons}
        
        Write a concise, professional, startup-quality analysis (3 bullet points max) advising the user whether they should buy a Bike, Car, EV, or stick to Public Transport / RideSharing. Focus on financial wisdom, carbon footprint, and convenience.
        """
        response = client.models.generate_content(model=MODEL, contents=prompt)
        return response.text.strip()
    except Exception as e:
        print(f"[GeminiService] Failed to generate TravelTwin advisory: {e}. Using mock.")
        return default_response

def get_assistant_reply(message: str, chat_context: Dict[str, Any]) -> str:
    """
    Handle conversational interactions with the Gemini Travel Assistant.
    """
    # Analyze the message and formulate smart mock reply if Gemini is absent
    msg_lower = message.lower()
    
    # Pre-calculated summaries from context
    profile = chat_context.get("profile", {})
    routes = chat_context.get("routes", [])
    rides = chat_context.get("rides", [])
    
    mock_response = (
        "Hello! I am your SmartMove Travel Assistant. I have access to your profile, "
        "TransitSync route history, and ride logs.\n\n"
        "Ask me anything about route planning, saving commuting costs, carbon footprint, "
        "or whether to purchase a new vehicle!"
    )
    
    if "route" in msg_lower or "way" in msg_lower or "destination" in msg_lower or "travel" in msg_lower:
        mock_response = (
            "Looking at your route history, your most frequent search is from **Hostel to College**. "
            "To save money, I recommend using the **RideShare AI** matching engine. It costs around 45% less than "
            "private cabs and cuts your ride carbon footprint in half. Alternatively, you can board the Metro Line-1, "
            "which completely bypasses peak hour traffic at 8:30 AM."
        )
    elif "buy" in msg_lower or "bike" in msg_lower or "car" in msg_lower or "ev" in msg_lower or "own" in msg_lower:
        mock_response = (
            "According to your TravelTwin simulator results, buying an **EV** is highly beneficial if your daily commute "
            "is above 25 km. Although the EMI is higher, you'll save about 3,200 INR per month on fuel. "
            "If your income is under 40,000 INR, however, stick to a **Bike** or **RideSharing** to avoid high debt ratios."
        )
    elif "save" in msg_lower or "cost" in msg_lower or "money" in msg_lower or "spend" in msg_lower:
        mock_response = (
            "Here are 3 ways to reduce your monthly transit bills based on your habits:\n"
            "1. **Carpool via RideShare AI** when traveling between 8:00 AM - 10:00 AM. It saves 120 INR per trip compared to cabs.\n"
            "2. **Use Metro Line-1** for longer commutes. It is immune to peak congestion fares.\n"
            "3. Earn the **Green Commuter** badge by completing 10 eco-rides, which locks in an extra 10% discount on future SmartMove partner bookings!"
        )
    elif "carbon" in msg_lower or "co2" in msg_lower or "green" in msg_lower or "eco" in msg_lower:
        mock_response = (
            "You have saved **42 kg of CO2** this month! That is equivalent to planting 2 trees. "
            "Most of your savings come from sharing rides. To unlock the 'Eco Traveler' badge, "
            "you just need to log 3 more rides or walk/cycle for short distances under 2 km."
        )
    elif "pattern" in msg_lower or "habit" in msg_lower or "history" in msg_lower:
        mock_response = (
            "Your travel patterns show a regular weekday commute between **Hostel and College** departing around **8:30 AM**. "
            "You also have weekend routes to **City Center** on Saturday evenings. I suggest setting up a 'Scheduled Ride' "
            "for your weekday trips so matches are ready for you in one-click!"
        )

    if not client:
        return mock_response

    try:
        prompt = f"""
        You are the SmartMove AI Personal Travel Assistant.
        You have direct access to the user's dashboard records:
        User Context: {chat_context}
        
        User's Message: "{message}"
        
        Provide a concise, helpful, and conversational response (max 4-5 sentences). Support markdown. Direct the user to specific modules like 'TransitSync', 'RideShare', or 'TravelTwin' where appropriate.
        """
        response = client.models.generate_content(model=MODEL, contents=prompt)
        return response.text.strip()
    except Exception as e:
        print(f"[GeminiService] AI Assistant request failed: {e}. Using fallback.")
        return mock_response
