# Environment Variables Setup

This project uses environment variables to store API keys securely. Follow these steps to set up your environment variables:

## 1. Copy the Example File

```bash
cp .env.example .env
```

## 2. Add Your API Keys

Edit the `.env` file and replace the placeholder values with your actual API keys:

```env
# Weather API Configuration
OPEN_WEATHER_API_KEY=your_actual_openweather_api_key

# News API Configuration  
GNEWS_API_KEY=your_actual_gnews_api_key

# Google Maps API Configuration
GOOGLE_MAPS_API_KEY=your_actual_google_maps_api_key
```

## 3. Get API Keys

### OpenWeather API
- Visit: https://openweathermap.org/api
- Sign up for a free account
- Get your API key from the dashboard

### GNews API
- Visit: https://gnews.io/
- Sign up for a free account
- Get your API key from the dashboard

### Google Maps API
- Visit: https://developers.google.com/maps/documentation/geocoding/get-api-key
- Create a new project or select existing one
- Enable the Geocoding API
- Create credentials and get your API key

## 4. Usage in Code

The environment variables are automatically imported using the `@env` module:

```typescript
import { OPEN_WEATHER_API_KEY, GNEWS_API_KEY, GOOGLE_MAPS_API_KEY } from '@env';

// Use the variables in your code
const apiUrl = `https://api.openweathermap.org/data/2.5/weather?appid=${OPEN_WEATHER_API_KEY}`;
```

## 5. Security Notes

- Never commit your `.env` file to version control
- The `.env` file is already added to `.gitignore`
- Use `.env.example` to document required environment variables
- Keep your API keys secure and don't share them publicly

## 6. Troubleshooting

If you encounter issues:

1. Make sure you've installed `react-native-dotenv`:
   ```bash
   npm install react-native-dotenv
   ```

2. Restart your Metro bundler:
   ```bash
   npx react-native start --reset-cache
   ```

3. Clean and rebuild your project:
   ```bash
   # For Android
   cd android && ./gradlew clean && cd ..
   npx react-native run-android
   
   # For iOS
   cd ios && xcodebuild clean && cd ..
   npx react-native run-ios
   ```
