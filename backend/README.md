# Askisi Backend API

Flask-based REST API for the Askisi fitness tracking platform.

## API Endpoints

### Authentication
All endpoints require Bearer token authentication using Supabase session token:
```
Authorization: Bearer <supabase_access_token>
```

### Diet Endpoints

#### POST `/api/diet/log`
Log a meal with AI nutritional analysis.

**Request Body:**
```json
{
  "log_text": "3 eggs, 2 toast, and a glass of milk",
  "context_detected": "breakfast",
  "image_url": "https://..." // optional
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "log_text": "...",
    "total_calories": 450,
    "total_protein": 35,
   "total_carbs": 40,
    "total_fats": 15,
    "created_at": "2026-02-01T..."
  },
  "ai_advice": "Good protein-rich breakfast! Consider adding some fruit..."
}
```

#### GET `/api/diet/logs?limit=20`
Retrieve user's diet history.

---

### Workout Endpoints

#### POST `/api/workout/log`
Log a workout with AI feedback.

**Request Body:**
```json
{
  "log_text": "Bench Press 5x5 100kg, Squats 3x8 120kg",
  "exercises": [
    {
      "exercise_name": "Bench Press",
      "sets": "5",
      "reps": "5",
      "weight_kg": "100"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "log_text": "...",
    "total_volume_kg": 2500,
    "intensity_rating": "High",
    "created_at": "2026-02-01T..."
  },
  "ai_feedback": "Excellent volume! Focus on progressive overload..."
}
```

#### GET `/api/workout/logs?limit=20`
Retrieve workout history with exercises.

---

### Goals Endpoints

#### GET `/api/goals`
Get user's fitness goals.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "primary_goal": "Build Muscle Mass",
    "target_description": "Gain 5kg of lean muscle in 3 months",
    "updated_at": "2026-02-01T..."
  }
}
```

#### POST `/api/goals`
Create or update user's goals.

**Request Body:**
```json
{
  "primary_goal": "Build Muscle Mass",
  "target_description": "Gain 5kg of lean muscle in 3 months"
}
```

---

### Progress Endpoints

#### GET `/api/progress?days=30`
Get progress data for specified period.

**Response:**
```json
{
  "success": true,
  "data": {
    "daily_progress": [...],
    "diet_summary": [...],
    "workout_summary": [...],
    "ai_insights": "Great progress this month! Your calorie intake..."
  }
}
```

#### POST `/api/progress/daily`
Update daily progress entry.

**Request Body:**
```json
{
  "date": "2026-02-01",
  "weight_body_lbs": 175.5,
  "mood_rating": 8
}
```

---

### AI Endpoints

#### POST `/api/ai/advice`
Get general AI coaching advice.

**Request Body:**
```json
{
  "query": "Should I increase protein intake on rest days?"
}
```

**Response:**
```json
{
  "success": true,
  "advice": "Yes! Protein synthesis continues 24-48 hours after training..."
}
```

---

### Payment Endpoints

#### POST `/api/payment/initiate`
Initiate M-Pesa STK push.

**Request Body:**
```json
{
  "phone_number": "254712345678",
  "amount": 100
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "MerchantRequestID": "...",
    "CheckoutRequestID": "...",
    "ResponseCode": "0",
    "ResponseDescription": "Success..."
  }
}
```

#### POST `/api/payment/callback`
M-Pesa callback handler (called by Safaricom).

---

## Error Responses

All endpoints return errors in this format:
```json
{
  "success": false,
  "error": "Error message",
  "details": "Detailed error information"
}
```

### Common Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request (invalid input)
- `401` - Unauthorized (missing/invalid token)
- `404` - Not Found
- `500` - Internal Server Error

## Development

### Running Locally
```bash
python app.py
```

Server starts on `http://localhost:5000` (or PORT from .env)

### Testing Endpoints
Use curl, Postman, or Thunder Client:

```bash
# Example: Log a diet
curl -X POST http://localhost:5000/api/diet/log \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \ 
  -d '{"log_text":"Chicken and rice","context_detected":"lunch"}'
```

### Environment Variables
See `.env.example` in project root for required variables.

## AI Integration

The backend uses Google's Gemini 1.5 Flash model for:
- Nutritional analysis and macro estimation
- Workout volume and intensity assessment
- Progress interpretation and insights
- General fitness coaching

AI responses are cached per request to optimize API usage.

## Database

All database operations use Supabase client with:
- Service role key for admin operations
- Row Level Security (RLS) policies for user data isolation
- Automatic timestamp management
- Transaction support for multi-table operations

## Security

- All routes verify Supabase JWT token
- User ID extracted from verified token
- RLS policies prevent unauthorized data access
- Input sanitization on all endpoints
- CORS restricted to known origins
