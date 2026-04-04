// RainCheck - Mock Data & API Service
// Replace these with real API calls when backend is ready

export const mockWeather = {
  temperature: 28,
  condition: 'Heavy Rain',
  icon: '🌧️',
  humidity: 94,
  windSpeed: 18,
  rainfall: 12,
  visibility: 5,
  location: 'Chennai, Tamil Nadu',
  updatedAt: 'Just now',
};

export const mockRisk = {
  level: 'HIGH', // 'LOW' | 'MEDIUM' | 'HIGH'
  score: 78, // 0–100
  recommendation: 'Do NOT go out',
  recommendationDetail: 'Road conditions are dangerous. Storm alert active.',
};

export const mockEarnings = {
  normalDay: 1200,
  todayEstimate: 780,
  impactPercent: -35,
  impactReason: 'Due to heavy rain & fewer orders',
  note: 'Orders are 40% lower. Tips unlikely due to weather. Fuel costs higher.',
};

export const mockAreaStatus = [
  {
    id: '1',
    text: 'Heavy rain in your delivery zone',
    sub: 'T. Nagar, Anna Nagar, Velachery affected',
    severity: 'high',
  },
  {
    id: '2',
    text: 'Possible waterlogging on GST Road',
    sub: 'Avoid Kathipara flyover area',
    severity: 'medium',
  },
  {
    id: '3',
    text: 'Government advisory: limit travel',
    sub: 'Non-essential travel discouraged until 6 PM',
    severity: 'medium',
  },
];

export const mockAlerts = [
  {
    id: '1',
    title: 'Red Alert: Extreme Rainfall',
    description:
      'IMD has issued a red alert for Chennai. Rainfall exceeding 20mm/hour expected until 8 PM. Avoid all non-essential outdoor activity.',
    severity: 'critical',
    category: 'weather',
    time: '10 mins ago',
  },
  {
    id: '2',
    title: 'Flood Risk: Adyar River',
    description:
      'Water levels at Adyar river have risen significantly. Flood gates may be opened. Areas near the river bank should remain on high alert.',
    severity: 'critical',
    category: 'weather',
    time: '35 mins ago',
  },
  {
    id: '3',
    title: 'Govt. Advisory: Limit Travel',
    description:
      'Greater Chennai Corporation advises delivery workers to reduce non-essential travel until the storm passes. Schools and offices closed today.',
    severity: 'warning',
    category: 'govt',
    time: '1 hr ago',
  },
  {
    id: '4',
    title: 'Waterlogging: GST Road',
    description:
      'Severe waterlogging reported near Kathipara junction and Guindy. Two-wheelers advised to use alternate routes via Mount Road.',
    severity: 'warning',
    category: 'weather',
    time: '1.5 hrs ago',
  },
  {
    id: '5',
    title: 'Surge Pay Active',
    description:
      'Platform surge pricing is currently active in Nungambakkam, Kilpauk, and Anna Nagar. Earnings are 1.4x for orders taken now.',
    severity: 'info',
    category: 'info',
    time: '2 hrs ago',
  },
  {
    id: '6',
    title: 'Possible Lockdown Alert',
    description:
      'District collector has hinted at a possible Section 144 if rainfall continues. Stay tuned for official updates.',
    severity: 'warning',
    category: 'govt',
    time: '3 hrs ago',
  },
];

export const mockInsights = {
  weeklyData: [
    { day: 'Mon', normal: 1200, actual: 1200, hasRain: false },
    { day: 'Tue', normal: 1200, actual: 840, hasRain: true },
    { day: 'Wed', normal: 1200, actual: 1200, hasRain: false },
    { day: 'Thu', normal: 1200, actual: 300, hasRain: true },
    { day: 'Fri', normal: 1200, actual: 960, hasRain: true },
    { day: 'Sat', normal: 1200, actual: 1200, hasRain: false },
    { day: 'Sun', normal: 1200, actual: null, hasRain: true },
  ],
  stats: {
    rainImpactPercent: -40,
    lightRainSurge: 22,
    rainDaysThisWeek: 3,
    totalWeeklyEarnings: 4200,
  },
  bestTimes: {
    today: '5 PM – 9 PM',
    peakZone: 'Adyar, Mylapore',
  },
  tip: 'Rain usually clears after 6 PM in your area. Demand spikes 30 min after rain stops — be ready to go online quickly.',
  monthlyWarning:
    'You lost ~₹3,200 on rain days last month. Consider taking surge orders during light rain instead of staying home.',
};

export const mockProfile = {
  name: 'Arjun Kumar',
  initials: 'AK',
  city: 'Chennai',
  state: 'Tamil Nadu',
  preferredHours: '10 AM – 10 PM',
  vehicle: 'Two-wheeler',
  platforms: 'Swiggy + Zomato',
  verified: true,
  memberSince: 'Jan 2026',
  appVersion: '1.2.0',
  notifications: {
    rainAlerts: true,
    govtAdvisories: true,
    floodWarnings: true,
    earningsInsights: false,
  },
};

// Simulated async fetchers (swap with real API calls)
export const fetchWeather = async () => {
  await new Promise((r) => setTimeout(r, 400));
  return mockWeather;
};

export const fetchRisk = async () => {
  await new Promise((r) => setTimeout(r, 300));
  return mockRisk;
};

export const fetchAlerts = async () => {
  await new Promise((r) => setTimeout(r, 300));
  return mockAlerts;
};

export const fetchInsights = async () => {
  await new Promise((r) => setTimeout(r, 300));
  return mockInsights;
};

export const fetchProfile = async () => {
  await new Promise((r) => setTimeout(r, 200));
  return mockProfile;
};
