from flask import Blueprint, request, jsonify
from supabase_client import get_client
from ai_agent import interpret_progress
from datetime import datetime, timedelta

progress_bp = Blueprint('progress', __name__)

@progress_bp.route('/api/progress', methods=['GET'])
def get_progress():
    """Get user's progress data"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user_id = user_response.user.id
        
        # Get query parameters
        days = request.args.get('days', 30, type=int)
        
        # Calculate date range
        end_date = datetime.now().date()
        start_date = end_date - timedelta(days=days)
        
        # Fetch progress data
        progress_result = supabase.table('daily_progress')\
            .select('*')\
            .eq('user_id', user_id)\
            .gte('date', start_date.isoformat())\
            .lte('date', end_date.isoformat())\
            .order('date', desc=True)\
            .execute()
        
        # Fetch recent diet logs for summary
        diet_result = supabase.table('diet_logs')\
            .select('total_calories, total_protein, created_at')\
            .eq('user_id', user_id)\
            .gte('created_at', start_date.isoformat())\
            .execute()
        
        # Fetch recent workout logs for summary
        workout_result = supabase.table('workout_logs')\
            .select('total_volume_kg, created_at')\
            .eq('user_id', user_id)\
            .gte('created_at', start_date.isoformat())\
            .execute()
        
        # Get user goal for AI analysis
        goal_response = supabase.table('goals').select('primary_goal').eq('user_id', user_id).limit(1).execute()
        user_goal = goal_response.data[0]['primary_goal'] if goal_response.data else None
        
        # Generate AI insights if we have data
        ai_insights = None
        if progress_result.data or diet_result.data or workout_result.data:
            progress_summary = {
                'daily_progress_records': len(progress_result.data),
                'diet_logs': len(diet_result.data),
                'workout_logs': len(workout_result.data),
                'recent_data': progress_result.data[:7] if progress_result.data else []
            }
            ai_insights = interpret_progress(progress_summary, user_goal)
        
        return jsonify({
            "success": True,
            "data": {
                "daily_progress": progress_result.data,
                "diet_summary": diet_result.data,
                "workout_summary": workout_result.data,
                "ai_insights": ai_insights
            }
        }), 200
        
    except Exception as e:
        print(f"Error fetching progress: {e}")
        return jsonify({"error": "Failed to fetch progress", "details": str(e)}), 500

@progress_bp.route('/api/progress/daily', methods=['POST'])
def update_daily_progress():
    """Update daily progress entry"""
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
        
        # Extract data
        date = data.get('date', datetime.now().date().isoformat())
        weight_body_lbs = data.get('weight_body_lbs')
        mood_rating = data.get('mood_rating')
        
        # Check if entry exists for this date
        existing = supabase.table('daily_progress')\
            .select('id')\
            .eq('user_id', user_id)\
            .eq('date', date)\
            .execute()
        
        progress_data = {
            'user_id': user_id,
            'date': date,
            'weight_body_lbs': weight_body_lbs,
            'mood_rating': mood_rating
        }
        
        if existing.data:
            # Update existing entry
            result = supabase.table('daily_progress')\
                .update(progress_data)\
                .eq('user_id', user_id)\
                .eq('date', date)\
                .execute()
        else:
            # Create new entry
            result = supabase.table('daily_progress').insert(progress_data).execute()
        
        return jsonify({
            "success": True,
            "data": result.data[0] if result.data else None
        }), 200
        
    except Exception as e:
        print(f"Error updating daily progress: {e}")
        return jsonify({"error": "Failed to update progress", "details": str(e)}), 500
