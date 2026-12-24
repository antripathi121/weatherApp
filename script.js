// Weather Dashboard
// Live data comes from the free Open-Meteo API (no API key needed).
// The API response is converted into our own data shape, then rendered.
// Temperatures are always stored in Celsius and only converted when shown.

// ---------- Fallback data ----------
// Shown only if the very first load fails (e.g. no internet connection).
// Conditions are Open-Meteo weather codes, the same as live data.
const sampleWeather = {
  current: {
    city: "Kanpur, India",
    date: "2026-12-19",
    tempC: 21,
    feelsLikeC: 20,
    condition: 1,
    isDay: true,
    windKph: 6,
    humidity: 72,
  },
  daily: [
    { date: "2026-12-20", condition: 45, maxC: 20, minC: 8 },
    { date: "2026-12-21", condition: 1,  maxC: 22, minC: 9 },
    { date: "2026-12-22", condition: 0,  maxC: 23, minC: 9 },
    { date: "2026-12-23", condition: 2,  maxC: 21, minC: 10 },
    { date: "2026-12-24", condition: 3,  maxC: 19, minC: 8 },
    { date: "2026-12-25", condition: 61, maxC: 17, minC: 9 },
    { date: "2026-12-26", condition: 0,  maxC: 21, minC: 8 },
  ],
};

const DEFAULT_CITY = "Kanpur";

// ---------- Weather codes ----------
// Open-Meteo uses WMO weather codes: https://open-meteo.com/en/docs
// theme picks the page background (see body[data-theme] in style.css)
const WEATHER_CODES = [
  { codes: [0],            emoji: "☀️", label: "Clear sky",     theme: "sunny" },
  { codes: [1],            emoji: "🌤️", label: "Mainly clear",  theme: "sunny" },
  { codes: [2],            emoji: "⛅", label: "Partly cloudy", theme: "cloudy" },
  { codes: [3],            emoji: "☁️", label: "Overcast",      theme: "cloudy" },
  { codes: [45, 48],       emoji: "🌫️", label: "Fog",           theme: "cloudy" },
  { codes: [51, 53, 55],   emoji: "🌦️", label: "Drizzle",       theme: "rainy" },
  { codes: [56, 57],       emoji: "🌧️", label: "Freezing drizzle", theme: "rainy" },
  { codes: [61, 63, 65],   emoji: "🌧️", label: "Rain",          theme: "rainy" },
  { codes: [66, 67],       emoji: "🌧️", label: "Freezing rain", theme: "rainy" },
  { codes: [71, 73, 75, 77], emoji: "❄️", label: "Snow",        theme: "cloudy" },
  { codes: [80, 81, 82],   emoji: "🌦️", label: "Rain showers",  theme: "rainy" },
  { codes: [85, 86],       emoji: "🌨️", label: "Snow showers",  theme: "cloudy" },
  { codes: [95, 96, 99],   emoji: "⛈️", label: "Thunderstorm",  theme: "rainy" },
];

// Clear skies at night get a moon instead of a sun
const NIGHT_CONDITIONS = {
  0: { emoji: "🌙", label: "Clear night", theme: "night" },
  1: { emoji: "🌙", label: "Mainly clear", theme: "night" },
};

const UNKNOWN_CONDITION = { emoji: "🌡️", label: "Unknown", theme: "default" };

function getCondition(code, isDay = true) {
  if (!isDay && NIGHT_CONDITIONS[code]) {
    return NIGHT_CONDITIONS[code];
  }
  return WEATHER_CODES.find((entry) => entry.codes.includes(code)) ?? UNKNOWN_CONDITION;
}

function getWeatherEmoji(code, isDay = true) {
  return getCondition(code, isDay).emoji;
}

// ---------- Units ----------
let unit = "C"; // "C" or "F"

function toFahrenheit(c) {
  return c * 9 / 5 + 32;
}

// Format a Celsius value in the current unit, e.g. "21°C" or "70°F"
function formatTemp(celsius, showUnit = true) {
  const value = unit === "F" ? toFahrenheit(celsius) : celsius;
  return `${Math.round(value)}°${showUnit ? unit : ""}`;
}

// ---------- Dates ----------
// Adding "T00:00" makes the date local time, so the day never shifts
// by one for users in timezones behind UTC.
function formatDate(dateString, options) {
  return new Date(`${dateString}T00:00`).toLocaleDateString("en-IN", options);
}

// ---------- API ----------
// Returns the first matching place ({ name, latitude, longitude, country, ... })
// or null if no city was found.
async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status}`);
  }

  const data = await response.json();
  return data.results?.[0] ?? null;
}

// Returns Open-Meteo's raw JSON: { current: {...}, daily: {...}, ... }
async function getWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch weather: ${response.status}`);
  }

  const data = await response.json();
  return data;
}

// Converts the API response into the same shape as sampleWeather,
// so renderCurrent() and renderForecast() work without changes.
function toWeatherData(place, apiData) {
  const { current, daily } = apiData;

  return {
    current: {
      city: [place.name, place.country].filter(Boolean).join(", "),
      date: current.time.slice(0, 10),
      tempC: current.temperature_2m,
      feelsLikeC: current.apparent_temperature,
      condition: current.weather_code,
      isDay: current.is_day === 1,
      windKph: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
    },
    daily: daily.time.map((date, i) => ({
      date: date,
      condition: daily.weather_code[i],
      maxC: daily.temperature_2m_max[i],
      minC: daily.temperature_2m_min[i],
    })),
  };
}

// Reverse geocoding (coordinates → place name), which Open-Meteo doesn't offer.
// Uses BigDataCloud's free client-side API (no key needed).
// Returns { name, country } in the same shape as getCoordinates().
async function getPlaceName(lat, lon) {
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Reverse geocoding failed: ${response.status}`);
  }

  const data = await response.json();
  return {
    // city can be an empty string in remote areas, so fall back step by step
    name: data.city || data.locality || data.principalSubdivision || "Your location",
    country: getCountryName(data.countryCode) || data.countryName,
  };
}

// "GB" → "United Kingdom" (BigDataCloud's own countryName is the long official name)
function getCountryName(countryCode) {
  if (!countryCode) return "";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode);
  } catch {
    return "";
  }
}

// Wraps the browser's callback-based geolocation in a Promise so we can await it
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(userError("Your browser doesn't support location. Please search for a city instead."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position.coords),
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "Location access was blocked. Allow it in your browser, or search for a city instead."
          : "Couldn't find your location. Please search for a city instead.";
        reject(userError(message));
      },
      { timeout: 10000 }
    );
  });
}

// ---------- Rendering ----------
const elements = {
  city: document.getElementById("current-city"),
  date: document.getElementById("current-date"),
  temp: document.getElementById("current-temp"),
  condition: document.getElementById("current-condition"),
  icon: document.getElementById("current-icon"),
  wind: document.getElementById("current-wind"),
  humidity: document.getElementById("current-humidity"),
  feels: document.getElementById("current-feels"),
  forecastList: document.getElementById("forecast-list"),
  cardTemplate: document.getElementById("forecast-card-template"),
  unitToggle: document.getElementById("unit-toggle"),
  dashboard: document.querySelector(".dashboard"),
  searchForm: document.getElementById("search-form"),
  cityInput: document.getElementById("city-input"),
  searchButton: document.getElementById("search-button"),
  locationButton: document.getElementById("location-button"),
  message: document.getElementById("search-message"),
};

function renderCurrent(data) {
  const condition = getCondition(data.condition, data.isDay);

  elements.city.textContent = data.city;
  elements.date.textContent = formatDate(data.date, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  elements.temp.textContent = formatTemp(data.tempC);
  elements.condition.textContent = condition.label;
  elements.icon.textContent = condition.emoji;
  elements.icon.setAttribute("aria-label", condition.label);
  elements.wind.textContent = `${Math.round(data.windKph)} km/h`;
  elements.humidity.textContent = `${data.humidity}%`;
  elements.feels.textContent = formatTemp(data.feelsLikeC);

  // Background colour follows the current condition
  document.body.dataset.theme = condition.theme;
}

// Build one card from the template and fill it with a day's data
function createForecastCard(day) {
  const card = elements.cardTemplate.content.cloneNode(true);
  const condition = getCondition(day.condition);

  card.querySelector(".forecast-day").textContent = formatDate(day.date, { weekday: "short" });

  const icon = card.querySelector(".forecast-icon");
  icon.textContent = condition.emoji;
  icon.setAttribute("aria-label", condition.label);

  const max = card.querySelector(".forecast-max");
  max.textContent = formatTemp(day.maxC, false);
  max.setAttribute("aria-label", `High ${formatTemp(day.maxC)}`);

  const min = card.querySelector(".forecast-min");
  min.textContent = formatTemp(day.minC, false);
  min.setAttribute("aria-label", `Low ${formatTemp(day.minC)}`);

  return card;
}

function renderForecast(days) {
  elements.forecastList.replaceChildren(...days.map(createForecastCard));
}

// ---------- App state ----------
let weatherData = null; // the data currently on screen, in our own shape
let isLoading = false;

function render() {
  elements.unitToggle.textContent = `Switch to °${unit === "C" ? "F" : "C"}`;
  if (!weatherData) return;
  renderCurrent(weatherData.current);
  renderForecast(weatherData.daily);
}

// ---------- Messages & loading ----------
// type is "info" (grey) or "error" (red); an empty text hides the message
function showMessage(text, type = "info") {
  elements.message.textContent = text;
  elements.message.dataset.type = type;
}

// An Error whose message is safe and friendly to show on the page
function userError(message) {
  const error = new Error(message);
  error.userMessage = message;
  return error;
}

function setLoading(loading) {
  isLoading = loading;
  elements.searchButton.disabled = loading;
  elements.locationButton.disabled = loading;
  elements.dashboard.setAttribute("aria-busy", String(loading));
}

// Runs fetchData() with a loading message, then shows the result or an error.
// Used by the search form, the location button and the first page load.
async function loadWeather(loadingText, fetchData) {
  if (isLoading) return; // ignore extra clicks while a request is running

  setLoading(true);
  showMessage(loadingText);

  try {
    weatherData = await fetchData();
    render();
    showMessage("");
  } catch (error) {
    console.error(error);
    let text = error.userMessage
      ?? "Couldn't load the weather. Check your internet connection and try again.";

    // If nothing has loaded yet, show sample data instead of an empty page
    if (!weatherData) {
      weatherData = sampleWeather;
      render();
      text += " Showing sample data for now.";
    }
    showMessage(text, "error");
  } finally {
    setLoading(false);
  }
}

function loadCity(city) {
  return loadWeather(`Loading weather for ${city}…`, async () => {
    const place = await getCoordinates(city);
    if (!place) {
      throw userError(`City not found: "${city}". Check the spelling and try again.`);
    }
    const apiData = await getWeather(place.latitude, place.longitude);
    return toWeatherData(place, apiData);
  });
}

function loadMyLocation() {
  return loadWeather("Finding your location…", async () => {
    const { latitude, longitude } = await getCurrentPosition();

    // Fetch the weather and the place name at the same time.
    // The name is a nice extra: if that lookup fails, we still show the weather.
    const [apiData, place] = await Promise.all([
      getWeather(latitude, longitude),
      getPlaceName(latitude, longitude).catch((error) => {
        console.warn(error);
        return { name: "Your location" };
      }),
    ]);

    return toWeatherData(place, apiData);
  });
}

// ---------- Events ----------
elements.unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  render();
});

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const city = elements.cityInput.value.trim();

  if (city === "") {
    showMessage("Please enter a city name.", "error");
    elements.cityInput.setAttribute("aria-invalid", "true");
    elements.cityInput.focus();
    return;
  }

  elements.cityInput.removeAttribute("aria-invalid");
  loadCity(city);
});

elements.locationButton.addEventListener("click", loadMyLocation);

// ---------- Start ----------
render();
loadCity(DEFAULT_CITY);
