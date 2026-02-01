# Askisi - AI-Powered Fitness Tracking Platform

> Your Elite AI Fitness Coach

Askisi is a full-stack fitness tracking application with AI-powered coaching, nutritional analysis, and workout feedback powered by Google's Gemini AI.

## 🌟 Features

- **AI Nutrition Analysis** - Log meals and get instant nutritional breakdowns and advice
- **AI Workout Feedback** - Track workouts and receive personalized coaching tips
- **Goal Management** - Set and track fitness goals (muscle gain, fat loss, etc.)
- **Progress Tracking** - Visualize your fitness journey with comprehensive analytics
- **Secure Authentication** - Powered by Supabase Auth with Row Level Security
- **Premium Payments** - M-Pesa integration for premium features (Kenya)
- **Dark Mode** - Beautiful, modern UI with dark/light theme support

## 🏗️ Architecture

### Frontend
- **Framework**: Next.js 16 (React 19)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Auth**: Supabase SSR
- **Icons**: Lucide React

### Backend
- **Framework**: Flask 3.0
- **Language**: Python 3.x
- **AI**: Google Gemini 1.5 Flash
- **Database**: Supabase (PostgreSQL)
- **Payments**: M-Pesa Daraja API

## 📁 Project Structure

```
ask isi/
├── frontend/              # Next.js frontend application
│   ├── app/
│   │   ├── dashboard/    # Protected dashboard routes
│   │   │   ├── diet/     # Diet logging
│   │   │   ├── workout/  # Workout logging
│   │   │   ├── settings/ # Goals & settings
│   │   │   └── ...
│   │   ├── login/        # Authentication
│   │   └── page.tsx      # Landing/login page
│   ├── utils/
│   │   ├── api.ts        # Backend API helpers
│   │   └── supabase/     # Supabase client setup
│   └── .env.local        # Frontend environment variables
│
├── backend/              # Flask backend API
│   ├── routes/           # API route modules
│   │   ├── diet.py       # Diet logging endpoints
│   │   ├── workout.py    # Workout logging endpoints
│   │   ├── goals.py      # Goals management
│   │   ├── progress.py   # Progress tracking
│   │   ├── ai.py         # AI coaching
│   │   └── payment.py    # M-Pesa integration
│   ├── app.py            # Main Flask application
│   ├── ai_agent.py       # Gemini AI integration
│   ├── supabase_client.py# Supabase admin client
│   ├── mpesa_client.py   # M-Pesa API client
│   └── requirements.txt  # Python dependencies
│
├── schema.sql            # Database schema & RLS policies
└── .env                  # Shared environment variables
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20+ and npm
- **Python** 3.9+
- **Supabase** account (free tier works)
- **Google AI Studio** account for Gemini API key
- (Optional) **M-Pesa** Daraja API credentials for payments

### 1. Database Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the `schema.sql` file in the Supabase SQL Editor
3. Note your Project URL and anon/service role keys

### 2. Environment Configuration

#### Root `.env` file (for backend):
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
PORT=5000

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# M-Pesa (optional, for payments)
DARAJA_CONSUMER_KEY=your_consumer_key
DARAJA_CONSUMER_SECRET=your_consumer_secret
MPESA_SHORTCODE=174379
MPESA_PASSKEY=your_passkey
MPESA_CALLBACK_URL=https://your-domain.com/api/payment/callback
MPESA_ENVIRONMENT=sandbox
```

#### Frontend `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run the backend server
python app.py
```

Backend will run on `http://localhost:5000`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

Frontend will run on `http://localhost:3000`

## 🔑 API Endpoints

### Diet
- `POST /api/diet/log` - Log meal with AI analysis
- `GET /api/diet/logs` - Get diet history

### Workout
- `POST /api/workout/log` - Log workout with AI feedback
- `GET /api/workout/logs` - Get workout history

### Goals
- `GET /api/goals` - Get user goals
- `POST /api/goals` - Create/update goals

### Progress
- `GET /api/progress` - Get progress data
- `POST /api/progress/daily` - Update daily progress

### AI
- `POST /api/ai/advice` - Get general AI coaching

### Payment
- `POST /api/payment/initiate` - Initiate M-Pesa payment
- `POST /api/payment/callback` - M-Pesa callback handler

All endpoints require Bearer token authentication (Supabase session token).

## 🧪 Testing M-Pesa Integration

### Using ngrok

1. Install ngrok: https://ngrok.com/download
2. Run ngrok:
   ```bash
   ngrok http 5000
   ```
3. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)
4. Update `.env`:
   ```env
   MPESA_CALLBACK_URL=https://abc123.ngrok.io/api/payment/callback
   ```
5. Restart backend server
6. Test payments using M-Pesa sandbox credentials

## 🔒 Security Features

- **Row Level Security (RLS)** - All database tables protected with RLS policies
- **JWT Authentication** - Supabase JWT tokens for API requests
- **Environment Variables** - Sensitive data stored in `.env` files (gitignored)
- **Input Validation** - Server-side validation for all inputs
- **CORS Configuration** - Restricted to localhost during development

## 📊 Database Schema

- `profiles` - User profiles (linked to auth.users)
- `goals` - User fitness goals
- `diet_logs` - Meal logging with AI analysis
- `diet_items` - Itemized nutrition data
- `workout_logs` - Workout sessions with AI feedback
- `workout_exercises` - Individual exercises
- `daily_progress` - Daily tracking data

See `schema.sql` for complete schema and RLS policies.

## 🎨 UI Features

- Responsive design (mobile-first)
- Dark/Light theme support
- Loading states and error handling
- Real-time AI feedback display
- Form validation
- Toast notifications

## 📝 Development Workflow

1. **Backend Development**:
   - Make changes in `backend/`
   - Test with Python: `python app.py`
   - Backend auto-reloads in debug mode

2. **Frontend Development**:
   - Make changes in `frontend/`
   - Next.js hot-reloads automatically
   - TypeScript errors shown in real-time

3. **Database Changes**:
   - Update `schema.sql`
   - Run in Supabase SQL Editor
   - Test RLS policies

## 🚢 Deployment

### Frontend (Vercel - Recommended)
```bash
cd frontend
vercel
```

### Backend (Railway/Render/Heroku)
1. Set environment variables in platform
2. Push code to Git repository
3. Connect repository to platform
4. Deploy

### Database
- Already hosted on Supabase (production-ready)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test thoroughly
5. Submit pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For issues, questions, or contributions:
- Create an issue in the repository
- Contact: [your-email@example.com]

## 🙏 Acknowledgments

- **Supabase** - Backend infrastructure
- **Google Gemini** - AI coaching
- **Vercel** - Next.js framework
- **Safaricom** - M-Pesa integration

---

Built with ❤️ for fitness enthusiasts
