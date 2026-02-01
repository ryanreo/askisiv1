from flask import Blueprint, request, jsonify
from supabase_client import get_client

diet_bp = Blueprint('diet', __name__)

from ai_agent import analyze_meal
import json

@diet_bp.route('/api/diet/log', methods=['POST'])
def log_diet():
    """Log a meal with AI analysis"""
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
        
        # Extract data
        meal_text = data.get('log_text', '')
        context = data.get('context_detected', 'Regular meal')
        image_url = data.get('image_url')
        
        if not meal_text:
            return jsonify({"error": "Meal description is required"}), 400
            
        # AI ANALYSIS
        ai_response_json = analyze_meal(meal_text, context)
        ai_data = {}
        try:
            ai_data = json.loads(ai_response_json)
        except:
            print(f"Failed to parse AI JSON: {ai_response_json}")
            ai_data = {"calories": 0, "protein": 0, "advice": "Analysis unavailable"}
        
        # Save to database
        diet_log_data = {
            'user_id': user_id,
            'log_text': meal_text,
            'image_url': image_url,
            'context_detected': context,
            'total_calories': ai_data.get('calories', 0),
            'total_protein': ai_data.get('protein', 0),
            'total_carbs': ai_data.get('carbs', 0),
            'total_fats': ai_data.get('fats', 0),
            'ai_advice': ai_data.get('advice', '')
        }
        
        result = supabase.table('diet_logs').insert(diet_log_data).execute()
        
        return jsonify({
            "success": True,
            "data": result.data[0] if result.data else None,
            "ai_advice": ai_data.get('advice', ''),
            "nutrients": ai_data
        }), 201
        
    except Exception as e:
        print(f"Error in diet logging: {e}")
        return jsonify({"error": "Failed to log meal", "details": str(e)}), 500

@diet_bp.route('/api/diet/logs', methods=['GET'])
def get_diet_logs():
    """Get user's diet history"""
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
        
        # Fetch logs
        result = supabase.table('diet_logs')\
            .select('*')\
            .eq('user_id', user_id)\
            .order('created_at', desc=True)\
            .limit(limit)\
            .execute()
        
        return jsonify({
            "success": True,
            "data": result.data
        }), 200
        
    except Exception as e:
        print(f"Error fetching diet logs: {e}")
        return jsonify({"error": "Failed to fetch diet logs", "details": str(e)}), 500
