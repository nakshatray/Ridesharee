import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai

def test_gemini():
    env_path = Path(__file__).resolve().parent / ".env"
    load_dotenv(dotenv_path=env_path)
    
    key = os.getenv("GEMINI_API_KEY", "")
    print(f"GEMINI_API_KEY exists: {bool(key)}")
    if key:
        print(f"Key starts with: {key[:10]}...")
        
    try:
        client = genai.Client(api_key=key)
        response = client.models.generate_content(
            model="gemini-2.0-flash-lite",
            contents="Say Hello World!"
        )
        print("Success! Gemini response:")
        print(response.text)
    except Exception as e:
        print(f"Error calling Gemini via SDK: {e}")
        
    # Also test requests raw call to see if it works
    import requests
    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={key}"
        payload = {
            "contents": [{"parts": [{"text": "Say Hello World!"}]}]
        }
        resp = requests.post(url, json=payload, timeout=10)
        print(f"REST Status: {resp.status_code}")
        if resp.status_code == 200:
            print("REST Success:", resp.json())
        else:
            print("REST Failure:", resp.text)
    except Exception as e:
        print(f"Error calling Gemini via REST: {e}")

if __name__ == "__main__":
    test_gemini()
