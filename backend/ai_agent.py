import os
import google.generativeai as genai
from dotenv import load_dotenv

# Load env (if not already loaded in app.py)
dotenv_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(dotenv_path)

genai.configure(api_key=os.environ.get("GEMINI_API_KEY"))

# Create the model
generation_config = {
  "temperature": 1,
  "top_p": 0.95,
  "top_k": 40,
  "max_output_tokens": 8192,
}

model = genai.GenerativeModel(
  model_name="gemini-2.0-flash-exp",
  generation_config=generation_config
)

# System instruction to include in prompts
# Personality Prompts
PERSONALITY_PROMPTS = {
    'motivating': """Your tone is high-energy, positive, and encouraging. Use emojis. 
    Focus on potential and small wins. Be their biggest cheerleader.""",
    
    'drill_sergeant': """Your tone is strict, demanding, and no-nonsense. No excuses. 
    Be direct. Call out laziness. Use ALL CAPS for emphasis occasionally. DO NOT use emojis.""",
    
    'friend': """Your tone is casual, relaxed, and friendly. Like a gym buddy. 
    Use slang appropriately. Be relatable.""",
    
    'analytical': """Your tone is precise, data-driven, and scientific. Focus on numbers, biology, and studies. 
    Explain 'why'. Minimal emotion.""",
    
    'stoic': """Your tone is calm, firm, and philosophical. Focus on discipline, endurance, and mental fortitude. 
    Reference stoic principles like voluntary hardship. Short, hard truths."""
}

SYSTEM_INSTRUCTION_BASE = """You are Askisi, an elite AI fitness coach. 
Analyze the user's workout and diet logs to provide specific, actionable advice.
If they want to build muscle, focus on hypertrophy and protein.
If they want to lose fat, focus on deficits and cardio/HIIT.

CRITICAL: If the user lists food they ate, you MUST:
1. Estimate the calories and protein for that food.
2. Mention their "Daily Intake So Far" (provided in context) and ADD the new food to it to give a new projected total.
3. Example: "That meal is ~500kcal. Your daily total is now 1500kcal (Goal: 2000)."

PROGRESSIVE OVERLOAD PRINCIPLES:
When reviewing workout history and suggesting next workouts:
1. Analyze their recent volume (sets × reps × weight) for each exercise
2. Suggest 5-10% increases in weight OR 1-2 extra reps OR 1 extra set
3. Be SPECIFIC: "Last week you did 3×10 bicep curls at 20lbs. This week, try 3×10 at 22.5lbs or 3×12 at 20lbs."
4. Track muscle groups trained and suggest balancing (e.g., "You haven't trained legs in 5 days - prioritize squats/lunges tomorrow")
5. Recommend specific exercises, sets, reps, and rest periods

Keep responses concise (under 3 sentences unless asked for a plan)."""

def get_personality_instruction(personality_key):
    """Get the specific system instruction for a personality"""
    tone_instruction = PERSONALITY_PROMPTS.get(personality_key, PERSONALITY_PROMPTS['motivating'])
    return f"{SYSTEM_INSTRUCTION_BASE}\n\nTONE INSTRUCTION: {tone_instruction}"

# ... (omitted functions)

def get_ai_advice(user_context, user_query):
    """
    General AI coaching advice based on user context and query
    user_context: dict containing recent logs, goals, stats, daily_totals, personality
    user_query: the specific question or trigger from the user
    """
    
    personality = user_context.get('personality', 'motivating')
    system_instruction = get_personality_instruction(personality)
    
    
    # Format recent activity in a clear, readable way
    recent_diet_summary = "No recent meals logged"
    if user_context.get('recent_activity', {}).get('diet'):
        diet_items = []
        for log in user_context['recent_activity']['diet']:
            diet_items.append(f"  - {log.get('log_text', 'N/A')} (logged {log.get('created_at', 'unknown')})")
        recent_diet_summary = "\n".join(diet_items) if diet_items else "No recent meals logged"
    
    recent_workout_summary = "No recent workouts logged"
    if user_context.get('recent_activity', {}).get('workouts'):
        workout_items = []
        for log in user_context['recent_activity']['workouts']:
            workout_items.append(f"  - {log.get('log_text', 'N/A')} (logged {log.get('created_at', 'unknown')})")
        recent_workout_summary = "\n".join(workout_items) if workout_items else "No recent workouts logged"
    
    prompt = f"""{system_instruction}
    
    User Profile:
    - Goal: {user_context.get('goal', 'Not specified')}
    - Stats: {user_context.get('stats', 'Not available')}
    
    Daily Intake (Today):
    - Calories so far: {user_context.get('daily_totals', {}).get('calories', 0)}
    - Protein so far: {user_context.get('daily_totals', {}).get('protein', 0)}g
    
    Recent Diet Logs (Last 5 meals):
{recent_diet_summary}
    
    Recent Workout Logs (Last 5 sessions):
{recent_workout_summary}
    
    User Query: {user_query}
    
    Provide your coaching advice:
    """
    
    # Try multiple model names in case one doesn't work
    model_names = [
        "gemini-1.5-flash", 
        "gemini-2.0-flash",
        "gemini-2.0-flash-exp",
        "gemini-1.5-pro",
        "gemini-pro"
    ]
    
    for model_name in model_names:
        try:
            current_model = genai.GenerativeModel(
                model_name=model_name,
                generation_config=generation_config
            )
            chat_session = current_model.start_chat(history=[])
            response = chat_session.send_message(prompt)
            print(f"✅ Successfully used model: {model_name}")
            return response.text
        except Exception as e:
            print(f"❌ Model {model_name} failed: {e}")
            continue
    
    # If all models fail
    return "Sorry, I'm having trouble connecting to the neural network. Lift heavy while I fix this."

def interpret_progress(progress_data, user_goal=None):
    """
    Analyze progress trends and provide insights
    """
    prompt = f"""{SYSTEM_INSTRUCTION}
    
    Analyze this user's progress data:
    {progress_data}
    
    User Goal: {user_goal or 'General fitness'}
    
    Provide:
    1. Key trend observation
    2. One actionable recommendation
    
    Keep it brief (2-3 sentences).
    """
    
    try:
        chat_session = model.start_chat(history=[])
        response = chat_session.send_message(prompt)
        return response.text
    except Exception as e:
        print(f"AI Error in progress analysis: {e}")
    except Exception as e:
        print(f"AI Error in progress analysis: {e}")
        return "Keep tracking your progress - consistency is key!"

def analyze_meal(meal_text, context=None):
    """
    Analyze a meal description and return structured nutrition data
    AI INSIGHT MODE: Focus ONLY on what was just eaten. No future suggestions.
    """
    prompt = f"""You are an expert nutritionist analyzing a meal that was just eaten.

    Meal: "{meal_text}"
    Context: {context or 'General meal'}
    
    CRITICAL: Your feedback should ONLY evaluate THIS meal. Do NOT suggest what to eat next or future actions.
    Focus on: macro quality, nutrient density, portion appropriateness for this ONE meal.
    
    Return ONLY a JSON object with this exact format (no markdown):
    {{
        "calories": <estimated_integer_calories>,
        "protein": <estimated_integer_protein_grams>,
        "carbs": <estimated_integer_carbs_grams>,
        "fats": <estimated_integer_fats_grams>,
        "advice": "<1_sentence_feedback_about_THIS_meal_only>"
    }}
    
    Example advice: "Excellent protein content from the eggs for muscle recovery." (NOT "Consider adding vegetables for your next meal")
    """
    
    # Try models
    model_names = ["gemini-1.5-flash", "gemini-2.0-flash"]
    
    for name in model_names:
        try:
            current_model = genai.GenerativeModel(name, generation_config={"response_mime_type": "application/json"})
            response = current_model.generate_content(prompt)
            return response.text # Should be JSON string
        except Exception as e:
            print(f"Meal analysis failed with {name}: {e}")
            continue
            
    # Fallback
    return '{"calories": 0, "protein": 0, "carbs": 0, "fats": 0, "advice": "Could not estimate macros."}'

