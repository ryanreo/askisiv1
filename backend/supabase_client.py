import os
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
dotenv_path = os.path.join(os.path.dirname(__file__), '..', '.env')
load_dotenv(dotenv_path)

# Initialize Supabase client lazily
_supabase: Client = None

def get_client() -> Client:
    """Get the Supabase client instance (Lazy Initialization)"""
    global _supabase
    if _supabase:
        return _supabase

    url: str = os.environ.get("SUPABASE_URL")
    key: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

    if not url or not key:
        # Fallback to NEXT_PUBLIC_ prefixed variables if standard ones are missing
        # This handles Vercel environments where users might confuse them
        url = url or os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
        key = key or os.environ.get("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY")

    if not url or not key:
        raise ValueError(f"Supabase Env Missing: URL={'Set' if url else 'None'}, KEY={'Set' if key else 'None'}")

    try:
        _supabase = create_client(url, key)
        return _supabase
    except Exception as e:
        print(f"Failed to initialize Supabase client: {e}")
        raise
