from flask import Blueprint, request, jsonify
from supabase_client import get_client

workout_bp = Blueprint('workout', __name__)

@workout_bp.route('/api/workout/log', methods=['POST'])
def log_workout():
    """Log a workout (NO AI - just save data)"""
    try:
        data = request.get_json()
        
        # Get user from auth header
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        # Verify user
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user_id = user_response.user.id
        
        # Ensure user profile exists
        profile_check = supabase.table('profiles').select('id').eq('id', user_id).execute()
        if not profile_check.data:
            # Create profile if it doesn't exist
            supabase.table('profiles').insert({
                'id': user_id,
                'is_premium': False
            }).execute()
        
        # Extract data
        log_text = data.get('log_text', '')
        exercises = data.get('exercises', [])
        
        if not log_text and not exercises:
            return jsonify({"error": "Workout data is required"}), 400
        
        # Calculate total volume (with safe parsing)
        total_volume = 0
        for ex in exercises:
            try:
                sets = int(ex.get('sets', 0) or 0)
                reps = int(ex.get('reps', 0) or 0)
                weight = float(ex.get('weight_kg', 0) or 0)
                total_volume += sets * reps * weight
            except (ValueError, TypeError):
                continue  # Skip invalid entries
        
        # Save workout log (NO AI FEEDBACK)
        workout_log_data = {
            'user_id': user_id,
            'log_text': log_text,
            'total_volume_kg': int(total_volume),
            'intensity_rating': 'Moderate'
        }
        
        log_result = supabase.table('workout_logs').insert(workout_log_data).execute()
        
        if not log_result.data:
            return jsonify({"error": "Failed to create workout log"}), 500
        
        workout_log_id = log_result.data[0]['id']
        
        # Save exercises
        if exercises:
            exercise_records = []
            for ex in exercises:
                try:
                    sets = int(ex.get('sets', 0) or 0)
                    reps = int(ex.get('reps', 0) or 0)
                    weight = float(ex.get('weight_kg', 0) or 0)
                    
                    exercise_records.append({
                        'workout_log_id': workout_log_id,
                        'exercise_name': ex.get('exercise_name'),
                        'sets': sets,
                        'reps': reps,
                        'weight_kg': weight,
                        'duration_mins': ex.get('duration_mins'),
                        'volume_kg': int(sets * reps * weight)
                    })
                except (ValueError, TypeError):
                    continue
            
            if exercise_records:
                supabase.table('workout_exercises').insert(exercise_records).execute()
        
        return jsonify({
            "success": True,
            "data": log_result.data[0],
            "message": "Workout logged successfully! View insights in Progress tab."
        }), 201
        
    except Exception as e:
        print(f"Error in workout logging: {e}")
        return jsonify({"error": "Failed to log workout", "details": str(e)}), 500

@workout_bp.route('/api/workout/logs', methods=['GET'])
def get_workout_logs():
    """Get user's workout history"""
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
        limit = request.args.get('limit', 20, type=int)
        
        # Fetch logs with exercises
        logs_result = supabase.table('workout_logs')\
            .select('*, workout_exercises(*)')\
            .eq('user_id', user_id)\
            .order('created_at', desc=True)\
            .limit(limit)\
            .execute()
        
        return jsonify({
            "success": True,
            "data": logs_result.data
        }), 200
        
    except Exception as e:
        print(f"Error fetching workout logs: {e}")
        return jsonify({"error": "Failed to fetch workout logs", "details": str(e)}), 500
