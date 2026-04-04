/**
 * RainCheck — Monitored Cities Registry
 *
 * Each entry maps the internal city slug (lowercase, used everywhere in the DB)
 * to its OpenWeatherMap query string and display name.
 *
 * To add a new city: append an entry here. No other file needs to change.
 *
 * OWM query format: "<CityName>,<ISO 3166-1 alpha-2 country code>"
 * Full list: https://openweathermap.org/find
 */

const CITIES = [
  {
    slug:       'chennai',
    owmQuery:   'Chennai,IN',
    displayName: 'Chennai',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'mumbai',
    owmQuery:   'Mumbai,IN',
    displayName: 'Mumbai',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'bengaluru',
    owmQuery:   'Bengaluru,IN',
    displayName: 'Bengaluru',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'hyderabad',
    owmQuery:   'Hyderabad,IN',
    displayName: 'Hyderabad',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'delhi',
    owmQuery:   'Delhi,IN',
    displayName: 'Delhi',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'kolkata',
    owmQuery:   'Kolkata,IN',
    displayName: 'Kolkata',
    timezone:   'Asia/Kolkata',
  },
  {
    slug:       'pune',
    owmQuery:   'Pune,IN',
    displayName: 'Pune',
    timezone:   'Asia/Kolkata',
  },
];

/** O(1) lookup by slug */
const CITY_MAP = Object.fromEntries(CITIES.map((c) => [c.slug, c]));

/** Returns city config by slug, or throws if not found */
const getCityBySlug = (slug) => {
  const city = CITY_MAP[slug.toLowerCase().trim()];
  if (!city) throw new Error(`City "${slug}" is not in the monitored cities list`);
  return city;
};

/** Returns all registered slugs */
const getAllSlugs = () => CITIES.map((c) => c.slug);

module.exports = { CITIES, CITY_MAP, getCityBySlug, getAllSlugs };