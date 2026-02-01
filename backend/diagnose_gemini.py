
import os
import google.generativeai as genai
from dotenv import load_dotenv
import sys

# Load env using explicit path to avoid ambiguity
dotenv_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(dotenv_path)

with open('diagnosis_log.txt', 'w') as f:
    def log(msg):
        print(msg)
        f.write(msg + '\n')

    log(f"Python Version: {sys.version}")
    
    try:
        log(f"Library Version: {genai.__version__}")
    except:
        log("Library Version: Unknown (no __version__)")

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        log("❌ ERROR: GEMINI_API_KEY not found in environment variables")
        sys.exit(1)

    log(f"Updated API Key: {api_key[:5]}...{api_key[-5:]}")

    genai.configure(api_key=api_key)

    log("\n--- Listing Available Models ---")
    try:
        for m in genai.list_models():
            if 'generateContent' in m.supported_generation_methods:
                log(f"- {m.name}")
    except Exception as e:
        log(f"❌ Error listing models: {e}")

    log("\n--- Testing Generation with 'gemini-1.5-flash' ---")
    try:
        model = genai.GenerativeModel("gemini-1.5-flash")
        response = model.generate_content("Hello")
        log(f"✅ Success! Response: {response.text}")
    except Exception as e:
        log(f"❌ Failed with gemini-1.5-flash: {e}")
