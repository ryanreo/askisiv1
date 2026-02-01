# M-Pesa Testing Guide with ngrok

This guide will help you set up ngrok to test M-Pesa payments locally.

## Step 1: Install ngrok

### Windows
1. Download from https://ngrok.com/download
2. Extract `ngrok.exe` to a folder (e.g., `C:\ngrok`)
3. Add to PATH or run from that folder

### Mac/Linux
```bash
# Using homebrew (Mac)
brew install ngrok

# Or download directly
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz
tar xvzf ngrok-v3-stable-linux-amd64.tgz
sudo mv ngrok /usr/local/bin
```

## Step 2: Create ngrok Account

1. Sign up at https://dashboard.ngrok.com/signup
2. Get your auth token from https://dashboard.ngrok.com/get-started/your-authtoken
3. Configure ngrok:
```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

## Step 3: Start Your Backend

```bash
cd backend
python app.py
```

Backend should be running on `http://localhost:5000`

## Step 4: Start ngrok Tunnel

Open a new terminal and run:
```bash
ngrok http 5000
```

You'll see output like:
```
Session Status                online
Account                       your-email@example.com
Version                       3.x.x
Region                        United States (us)
Latency                       -
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123xyz.ngrok.io -> http://localhost:5000
```

**Copy the HTTPS URL** (e.g., `https://abc123xyz.ngrok.io`)

## Step 5: Update Environment Variables

1. Open your `.env` file in the project root
2. Update the M-Pesa callback URL:
```env
MPESA_CALLBACK_URL=https://abc123xyz.ngrok.io/api/payment/callback
```

3. **Restart your backend** for changes to take effect:
```bash
# Stop the backend (Ctrl+C)
# Start it again
python app.py
```

## Step 6: Test M-Pesa Payment

### Using the Frontend
1. Start frontend: `npm run dev` (in frontend folder)
2. Navigate to payment section
3. Enter phone number (254XXXXXXXXX format)
4. Confirm payment on your phone

### Using curl
```bash
# Get your Supabase session token first (from browser dev tools)
TOKEN="your_supabase_token"

curl -X POST https://abc123xyz.ngrok.io/api/payment/initiate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "phone_number": "254712345678",
    "amount": 100
  }'
```

## Step 7: Monitor Callbacks

### ngrok Web Interface
Open http://127.0.0.1:4040 in your browser to see:
- All HTTP requests to your tunnel
- Request/response details
- Callback payloads from M-Pesa

### Backend Logs
Watch your backend terminal for:
```
M-Pesa Callback received: {...}
Payment successful: Success. Request accepted for processing
```

## Troubleshooting

### ngrok URL keeps changing
- Free ngrok accounts get a new URL each restart
- Update `.env` each time you restart ngrok
- Consider ngrok paid plan for static URLs

### Callback not received
1. Check ngrok is running: http://127.0.0.1:4040
2. Verify callback URL in `.env` matches ngrok URL
3. Ensure backend is running
4. Check M-Pesa Daraja portal for registered callback URL

### Payment fails immediately
- Verify M-Pesa credentials in `.env`
- Check you're using sandbox shortcode (174379)
- Ensure phone number format: 254XXXXXXXXX

### Backend not accessible via ngrok
- Verify backend is on port 5000
- Check ngrok points to correct port
- Ensure no firewall blocking ngrok

## Production Deployment

For production, replace ngrok with your actual domain:
```env
MPESA_CALLBACK_URL=https://yourdomain.com/api/payment/callback
```

Then register this URL in the M-Pesa Daraja portal.

## Security Notes

- Never commit your ngrok auth token
- Don't share your ngrok URLs publicly
- Use HTTPS URLs only for callbacks
- Validate all M-Pesa callbacks in production

## Useful Commands

```bash
# Start ngrok with custom subdomain (paid feature)
ngrok http --subdomain=myapp 5000

# Start ngrok with specific region
ngrok http --region=eu 5000

# View ngrok logs
# Open http://127.0.0.1:4040 in browser
```

---

**Note**: Keep both terminals open while testing:
1. Terminal 1: Backend (`python app.py`)
2. Terminal 2: ngrok (`ngrok http 5000`)
