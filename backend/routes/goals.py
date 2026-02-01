from flask import Blueprint, request, jsonify
from supabase_client import get_client

goals_bp = Blueprint('goals', __name__)

@goals_bp.route('/api/goals', methods=['GET'])
def get_goals():
    """Get user's fitness goals"""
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
        
        # Fetch goals
        result = supabase.table('goals').select('*').eq('user_id', user_id).execute()
        
        return jsonify({
            "success": True,
            "data": result.data[0] if result.data else None
        }), 200
        
    except Exception as e:
        print(f"Error fetching goals: {e}")
        return jsonify({"error": "Failed to fetch goals", "details": str(e)}), 500

@goals_bp.route('/api/goals', methods=['POST'])
def create_or_update_goals():
    """Create or update user's fitness goals"""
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
        
        primary_goal = data.get('primary_goal')
        target_description = data.get('target_description')
        
        if not primary_goal:
            return jsonify({"error": "Primary goal is required"}), 400
        
        # Check if goal exists
        existing = supabase.table('goals').select('id').eq('user_id', user_id).execute()
        
        goal_data = {
            'user_id': user_id,
            'primary_goal': primary_goal,
            'target_description': target_description
        }
        
        if existing.data:
            # Update existing goal
            result = supabase.table('goals')\
                .update(goal_data)\
                .eq('user_id', user_id)\
                .execute()
        else:
            # Create new goal
            result = supabase.table('goals').insert(goal_data).execute()
        
        return jsonify({
            "success": True,
            "data": result.data[0] if result.data else None
        }), 200
        
    except Exception as e:
        print(f"Error saving goals: {e}")
        return jsonify({"error": "Failed to save goals", "details": str(e)}), 500
