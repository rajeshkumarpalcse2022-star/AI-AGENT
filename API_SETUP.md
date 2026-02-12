# API Setup Instructions

## Weather Feature Setup

### Get OpenWeatherMap API Key (FREE)

1. Go to: https://openweathermap.org/api
2. Click "Sign Up" (Free account)
3. Verify your email
4. Go to "API Keys" section
5. Copy your API key
6. Add to `.env` file:
   ```
   WEATHER_API_KEY=your_api_key_here
   ```

**Free Plan Includes:**
- 60 calls per minute
- Current weather data
- 5-day forecast

---

## News Feature Setup

### Get NewsAPI Key (FREE)

1. Go to: https://newsapi.org/
2. Click "Get API Key"
3. Fill registration form (Free Developer plan)
4. Verify your email
5. Copy your API key from dashboard
6. Add to `.env` file:
   ```
   NEWS_API_KEY=your_api_key_here
   ```

**Free Plan Includes:**
- 100 requests per day
- Top headlines from 150+ countries
- Category filtering (tech, sports, business, etc.)

**Note:** Free plan only works on localhost, not production.

---

## After Adding Keys

1. Save the `.env` file
2. Restart the server:
   ```bash
   node server.js
   ```
3. Refresh your browser
4. Try voice commands:
   - "What's the weather?"
   - "Show me tech news"

---

## Testing Without API Keys

The app will still work without these keys, but will show error messages when you try to use weather/news features.
