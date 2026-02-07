from flask import Flask, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
import sys

# Add current directory to path for imports
sys.path.append(os.path.dirname(__file__))

# Load .env from parent directory
dotenv_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(dotenv_path)

app = Flask(__name__)

# Configure CORS
# Allow origins from env var (comma separated) or default to * for easier deployment debugging
allowed_origins = os.environ.get('ALLOWED_ORIGINS', '*').split(',')

CORS(app, resources={
    r"/api/*": {
        "origins": allowed_origins,
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Import and register blueprints
from routes.diet import diet_bp
from routes.workout import workout_bp
from routes.goals import goals_bp
from routes.progress import progress_bp
from routes.ai import ai_bp
from routes.payment import payment_bp
from routes.profile import profile_bp

app.register_blueprint(diet_bp)
app.register_blueprint(workout_bp)
app.register_blueprint(goals_bp)
app.register_blueprint(progress_bp)
app.register_blueprint(ai_bp)
app.register_blueprint(payment_bp)
app.register_blueprint(profile_bp)

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

@app.errorhandler(Exception)
def handle_exception(e):
    print(f"Unhandled exception: {e}")
    return jsonify({"error": "An unexpected error occurred", "details": str(e)}), 500

# Health check route
@app.route('/')
def home():
    return jsonify({
        "message": "Askisi Backend is running",
        "version": "1.0.0",
        "endpoints": {
            "diet": "/api/diet/log, /api/diet/logs",
            "workout": "/api/workout/log, /api/workout/logs",
            "goals": "/api/goals",
            "progress": "/api/progress, /api/progress/daily",
            "ai": "/api/ai/advice",
            "payment": "/api/payment/initiate, /api/payment/callback"
        }
    })

@app.route('/health')
def health():
    return jsonify({"status": "healthy"}), 200

@app.route('/api/debug')
def debug_env():
    """Debug environment variables"""
    try:
        # Check specific potentially problematic keys
        keys = [
            'SUPABASE_URL', 
            'SUPABASE_SERVICE_ROLE_KEY', 
            'NEXT_PUBLIC_SUPABASE_URL',
            'NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY',
            'GEMINI_API_KEY'
        ]
        
        status = {k: "SET" if os.environ.get(k) else "MISSING" for k in keys}
        status['cwd'] = os.getcwd()
        status['ls'] = os.listdir('.')
        
        return jsonify(status), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_ENV', 'development') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)
