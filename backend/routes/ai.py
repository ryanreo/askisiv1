from flask import Blueprint, request, jsonify
from supabase_client import get_client
from ai_agent import get_ai_advice
from datetime import datetime, timezone

ai_bp = Blueprint('ai', __name__)

@ai_bp.route('/api/ai/advice', methods=['POST'])
def get_advice():
    """Get general AI coaching advice"""
    try:
        data = request.get_json()
        
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user_id = user_response.user.id
        
        # Accept both 'query' and 'user_query' for backwards compatibility
        user_query = data.get('user_query') or data.get('query', '')
        
        if not user_query:
            return jsonify({"error": "Query is required"}), 400
        
        # Gather user context
        # Get profile
        profile_result = supabase.table('profiles')\
            .select('age, height, weight, gender, coach_personality')\
            .eq('id', user_id)\
            .execute()
            
        coach_personality = 'motivating'
        if profile_result.data and 'coach_personality' in profile_result.data[0]:
            coach_personality = profile_result.data[0]['coach_personality']
        
        # Get goals
        goal_result = supabase.table('goals')\
            .select('primary_goal, target_description')\
            .eq('user_id', user_id)\
            .execute()
        
        # Get recent activity (last 7 days total/summary) - Simplified for context
        today_start = datetime.now(timezone.utc).strftime('%Y-%m-%dT00:00:00+00:00')
        
        # 1. Get recent diet logs (last 5) for context
        recent_diet = supabase.table('diet_logs')\
            .select('log_text, created_at')\
            .eq('user_id', user_id)\
            .order('created_at', desc=True)\
            .limit(5)\
            .execute()
        
        # 2. Get recent workouts (last 5)
        recent_workouts = supabase.table('workout_logs')\
            .select('log_text, created_at')\
            .eq('user_id', user_id)\
            .order('created_at', desc=True)\
            .limit(5)\
            .execute()

        # 3. Calculate daily totals for today
        todays_logs = supabase.table('diet_logs')\
            .select('total_calories, total_protein')\
            .eq('user_id', user_id)\
            .gte('created_at', today_start)\
            .execute()
            
        daily_calories = sum(log.get('total_calories', 0) or 0 for log in todays_logs.data or [])
        daily_protein = sum(log.get('total_protein', 0) or 0 for log in todays_logs.data or [])
        
        # Build context
        user_context = {
            'goal': goal_result.data[0]['primary_goal'] if goal_result.data else 'Not specified',
            'stats': profile_result.data[0] if profile_result.data else {},
            'personality': coach_personality,
            'daily_totals': {
                'calories': daily_calories,
                'protein': daily_protein
            },
            'recent_activity': {
                'diet': recent_diet.data if recent_diet.data else [],
                'workouts': recent_workouts.data if recent_workouts.data else []
            }
        }
        
        # Get AI advice
        advice = get_ai_advice(user_context, user_query)
        
        return jsonify({
            "success": True,
            "advice": advice,
            # Return these so frontend can display them if needed
            "daily_totals": {
                "calories": daily_calories,
                "protein": daily_protein
            }
        }), 200
        
    except Exception as e:
        print(f"Error getting AI advice: {e}")
        return jsonify({"error": "Failed to get AI advice", "details": str(e)}), 500
