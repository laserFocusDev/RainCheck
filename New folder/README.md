# RainCheck 🌧️

> Helps delivery workers decide whether to work based on weather conditions and expected earnings impact.

## Quick Start

```bash
# Install dependencies
npm install

# Start Expo development server
npx expo start

# Run on device
npx expo start --ios       # iOS simulator
npx expo start --android   # Android emulator
```

## Project Structure

```
src/
├── screens/
│   ├── DashboardScreen.js   ← Main screen: weather + risk + earnings
│   ├── AlertsScreen.js      ← Filterable real-time alerts
│   ├── InsightsScreen.js    ← Weekly chart + earnings analytics
│   └── ProfileScreen.js    ← Worker profile + notification toggles
├── components/
│   ├── WeatherCard.js       ← Temperature, rain, wind, visibility
│   ├── RiskIndicator.js     ← Color-coded risk bar + recommendation
│   ├── EarningsCard.js      ← Daily earnings impact with bar chart
│   └── AlertBanner.js      ← Reusable alert card (critical/warning/info)
├── navigation/
│   └── AppNavigator.js      ← Bottom tab navigator
└── services/
    └── api.js               ← Mock data + async fetchers (swap for real API)
```

## Key Design Decisions

- **Mock data in `api.js`**: All `fetch*` functions are async but return mock data. Replace with real API calls without touching screens.
- **No external chart library**: Week chart built with plain `View` bars for zero dependency overhead. Swap with `victory-native` or `react-native-chart-kit` for production.
- **Risk levels**: LOW / MEDIUM / HIGH mapped to green / amber / red throughout the app.
- **Pull-to-refresh**: Dashboard and Alerts screens support pull-to-refresh.
- **Gradient note**: `WeatherCard` uses a flat blue background. For the gradient effect, install `expo-linear-gradient` and wrap the card content in `<LinearGradient colors={['#1a5fa8', '#3498db']}>`.

## Connecting a Real Backend

Replace the functions in `src/services/api.js`:

```js
export const fetchWeather = async () => {
  const res = await fetch('https://your-api.com/weather?city=chennai');
  return res.json();
};
```

The shape of the returned objects must match the mock data structure (see `api.js`).

## Screens Overview

### Dashboard
Answers: **"Should I go out and work right now?"**
- `WeatherCard`: Temperature, condition, humidity, wind, rainfall, visibility
- `RiskIndicator`: Animated bar + color-coded badge + recommendation text
- `EarningsCard`: Normal vs today comparison bars with ₹ amounts
- Area Status: Bullet list of local alerts (waterlogging, advisories)

### Alerts
- Filter pills: All / Critical / Weather / Govt / Info
- `AlertBanner`: Severity stripe (red/yellow/green) + badge + description
- Tab badge shows unread count

### Insights
- Weekly bar chart (normal vs actual earnings, colored by rain)
- Stats grid: rain impact %, surge %, rain days, total earned
- Best time to work today + peak delivery zone
- Monthly summary with actionable tip

### Profile
- Worker avatar, name, city, verified badge
- Editable preferences (city, hours, vehicle, platforms)
- Per-notification toggles (rain, govt, flood, earnings)
