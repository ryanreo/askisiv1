from flask import Blueprint, request, jsonify
from supabase_client import get_client

profile_bp = Blueprint('profile', __name__)

@profile_bp.route('/api/profile/sync', methods=['POST'])
def sync_profile():
    """Sync profile data from auth.users"""
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({"error": "Missing or invalid authorization"}), 401
        
        token = auth_header.replace('Bearer ', '')
        supabase = get_client()
        
        # Get user from auth
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            return jsonify({"error": "Invalid token"}), 401
        
        user = user_response.user
        user_id = user.id
        email = user.email
        
        # Check if profile exists
        profile_check = supabase.table('profiles').select('*').eq('id', user_id).execute()
        
        if profile_check.data:
            # Update existing profile
            result = supabase.table('profiles').update({
                'email': email,
                'username': email.split('@')[0] if email else None,
            }).eq('id', user_id).execute()
        else:
            # Create new profile
            result = supabase.table('profiles').insert({
                'id': user_id,
                'email': email,
                'username': email.split('@')[0] if email else None,
                'is_premium': False,
                'ai_insights_today': 0
            }).execute()
        
        print(f"✅ Profile synced for user: {user_id}")
        
        return jsonify({
            "success": True,
            "message": "Profile synced successfully!",
            "data": result.data
        }), 200
        
    except Exception as e:
        print(f"Error syncing profile: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": "Failed to sync profile", "details": str(e)}), 500
