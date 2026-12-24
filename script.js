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
    `&hourly=temperature_2m` +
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
  const { current, daily, hourly } = apiData;
  const today = current.time.slice(0, 10); // "2026-12-24T01:15" → "2026-12-24"

  return {
    current: {
      city: [place.name, place.country].filter(Boolean).join(", "),
      date: today,
      hour: Number(current.time.slice(11, 13)), // "2026-12-24T01:15" → 1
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
    // hourly covers all 7 days (168 hours): keep only today's 24
    hourly: hourly.time
      .map((time, i) => ({ time: time, tempC: hourly.temperature_2m[i] }))
      .filter((entry) => entry.time.startsWith(today))
      .map((entry) => ({ hour: Number(entry.time.slice(11, 13)), tempC: entry.tempC })),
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
  saveButton: document.getElementById("save-button"),
  savedList: document.getElementById("saved-list"),
  savedEmpty: document.getElementById("saved-empty"),
  hourlySection: document.getElementById("hourly-section"),
  hourlyChart: document.getElementById("hourly-chart"),
  hourlyTableBody: document.getElementById("hourly-table-body"),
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

// "0" → "12am", "15" → "3pm"
function formatHour(hour) {
  return `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;
}

// Stretch goal: today's temperature by hour as a CSS column chart.
// Column heights are set with a CSS variable (--h), so no styles live in the HTML.
function renderHourly(hours, currentHour) {
  elements.hourlySection.hidden = !hours || hours.length === 0;
  if (elements.hourlySection.hidden) return;

  const temps = hours.map((entry) => entry.tempC);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const range = max - min || 1;
  // Label only the warmest and coldest hours; the tooltip and table carry the rest
  const maxHour = hours[temps.indexOf(max)].hour;
  const minHour = hours[temps.indexOf(min)].hour;

  const columns = hours.map(({ hour, tempC }) => {
    const item = document.createElement("li");
    item.className = "hourly-item";
    if (hour === currentHour) item.classList.add("is-now");

    const value = document.createElement("span");
    value.className = "hourly-value";
    value.textContent = formatTemp(tempC, false);
    if (hour === maxHour || hour === minHour) value.classList.add("is-labelled");

    const bar = document.createElement("span");
    bar.className = "hourly-bar";
    // Coldest hour gets 15% of the height, warmest 100%
    bar.style.setProperty("--h", 15 + 85 * (tempC - min) / range);

    const label = document.createElement("span");
    label.className = "hourly-label";
    label.textContent = hour === currentHour ? "Now" : formatHour(hour);

    const tooltip = document.createElement("span");
    tooltip.className = "hourly-tooltip";
    tooltip.textContent = `${formatHour(hour)} · ${formatTemp(tempC)}`;

    item.append(value, bar, label, tooltip);
    return item;
  });
  elements.hourlyChart.replaceChildren(...columns);

  // On narrow screens the chart scrolls: bring the current hour into view
  const card = elements.hourlyChart.parentElement;
  const now = elements.hourlyChart.querySelector(".is-now");
  if (now && card.scrollWidth > card.clientWidth) {
    const offset = now.getBoundingClientRect().left - card.getBoundingClientRect().left;
    card.scrollLeft += offset - card.clientWidth / 2;
  }

  // Same data as a table for screen readers
  const rows = hours.map(({ hour, tempC }) => {
    const row = document.createElement("tr");
    const time = document.createElement("td");
    time.textContent = hour === currentHour ? `${formatHour(hour)} (now)` : formatHour(hour);
    const temp = document.createElement("td");
    temp.textContent = formatTemp(tempC);
    row.append(time, temp);
    return row;
  });
  elements.hourlyTableBody.replaceChildren(...rows);
}

// ---------- Saved data (localStorage) ----------
const STORAGE_KEYS = {
  savedCities: "weatherApp.savedCities",
  lastPlace: "weatherApp.lastPlace",
  unit: "weatherApp.unit",
};

// Reads JSON from localStorage. Old or broken data falls back instead of crashing.
function readStorage(key, fallback) {
  try {
    const text = localStorage.getItem(key);
    return text === null ? fallback : JSON.parse(text);
  } catch (error) {
    console.warn(`Ignoring broken saved data for ${key}`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // e.g. storage full or blocked in private browsing: the app still works
    console.warn(`Couldn't save ${key}`, error);
  }
}

// A place we can load weather for: { name, country, latitude, longitude }
function isValidPlace(place) {
  return Boolean(place)
    && typeof place.name === "string"
    && Number.isFinite(place.latitude)
    && Number.isFinite(place.longitude);
}

// Keep only the fields we need, so stored data stays small and predictable
function toPlace({ name, country, latitude, longitude }) {
  return { name, country: country ?? "", latitude, longitude };
}

// Same city if the names match (ignoring case) or the coordinates are within ~5 km.
// The coordinate check catches the same city found by search and by GPS.
function isSameCity(a, b) {
  const sameName = a.name.toLowerCase() === b.name.toLowerCase()
    && (a.country ?? "").toLowerCase() === (b.country ?? "").toLowerCase();
  const sameSpot = Math.abs(a.latitude - b.latitude) < 0.05
    && Math.abs(a.longitude - b.longitude) < 0.05;
  return sameName || sameSpot;
}

// ---------- App state ----------
let weatherData = null;  // the weather currently on screen, in our own shape
let currentPlace = null; // the place it belongs to (null for sample data)
let isLoading = false;

const storedCities = readStorage(STORAGE_KEYS.savedCities, []);
let savedCities = Array.isArray(storedCities) ? storedCities.filter(isValidPlace) : [];

function isSaved(place) {
  return savedCities.some((city) => isSameCity(city, place));
}

function saveCity(place) {
  if (isSaved(place)) return false; // never save the same city twice
  savedCities.push(toPlace(place));
  writeStorage(STORAGE_KEYS.savedCities, savedCities);
  return true;
}

function removeCity(place) {
  savedCities = savedCities.filter((city) => !isSameCity(city, place));
  writeStorage(STORAGE_KEYS.savedCities, savedCities);
}

// ---------- Rendering: saved cities ----------
function renderSaveButton() {
  const button = elements.saveButton;
  button.hidden = !currentPlace;
  if (!currentPlace) return;

  const saved = isSaved(currentPlace);
  button.setAttribute("aria-pressed", String(saved));
  button.textContent = saved ? "★ Saved" : "☆ Save";
  button.setAttribute("aria-label", saved
    ? `Remove ${currentPlace.name} from saved cities`
    : `Save ${currentPlace.name}`);
}

// Each saved city is a chip: a button that loads it, plus a small remove button
function renderSavedCities() {
  const chips = savedCities.map((city, index) => {
    const item = document.createElement("li");
    item.className = "chip";

    const load = document.createElement("button");
    load.type = "button";
    load.className = "chip-load";
    load.dataset.index = index;
    load.textContent = city.name;
    load.title = [city.name, city.country].filter(Boolean).join(", ");
    if (currentPlace && isSameCity(city, currentPlace)) {
      load.setAttribute("aria-current", "true");
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "chip-remove";
    remove.dataset.index = index;
    remove.setAttribute("aria-label", `Remove ${city.name}`);
    remove.textContent = "×";

    item.append(load, remove);
    return item;
  });

  elements.savedList.replaceChildren(...chips);
  elements.savedEmpty.hidden = savedCities.length > 0;
}

function render() {
  elements.unitToggle.textContent = `Switch to °${unit === "C" ? "F" : "C"}`;
  renderSaveButton();
  renderSavedCities();
  if (!weatherData) return;
  renderCurrent(weatherData.current);
  renderHourly(weatherData.hourly, weatherData.current.hour);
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
  elements.savedList.querySelectorAll(".chip-load").forEach((button) => {
    button.disabled = loading;
  });
  elements.dashboard.setAttribute("aria-busy", String(loading));
}

// Runs findPlace() to get { name, country, latitude, longitude }, fetches its
// weather, and shows the result or a friendly error.
// Used by the search form, saved-city chips, the location button and page load.
async function loadWeather(loadingText, findPlace) {
  if (isLoading) return; // ignore extra clicks while a request is running

  setLoading(true);
  showMessage(loadingText);

  try {
    const place = await findPlace();
    const apiData = await getWeather(place.latitude, place.longitude);
    weatherData = toWeatherData(place, apiData);
    currentPlace = toPlace(place);
    writeStorage(STORAGE_KEYS.lastPlace, currentPlace); // reopen here next time
    showMessage("");
  } catch (error) {
    console.error(error);
    let text = error.userMessage
      ?? "Couldn't load the weather. Check your internet connection and try again.";

    // If nothing has loaded yet, show sample data instead of an empty page
    if (!weatherData) {
      weatherData = sampleWeather;
      currentPlace = null;
      text += " Showing sample data for now.";
    }
    showMessage(text, "error");
  } finally {
    setLoading(false);
    render();
  }
}

function loadCity(city) {
  return loadWeather(`Loading weather for ${city}…`, async () => {
    const place = await getCoordinates(city);
    if (!place) {
      throw userError(`City not found: "${city}". Check the spelling and try again.`);
    }
    return place;
  });
}

// Saved cities and the last city already have coordinates: no geocoding needed
function loadPlace(place) {
  return loadWeather(`Loading weather for ${place.name}…`, async () => place);
}

function loadMyLocation() {
  return loadWeather("Finding your location…", async () => {
    const { latitude, longitude } = await getCurrentPosition();

    // The name is a nice extra: if that lookup fails, we still show the weather
    const named = await getPlaceName(latitude, longitude).catch((error) => {
      console.warn(error);
      return { name: "Your location", country: "" };
    });
    return { ...named, latitude, longitude };
  });
}

// ---------- Events ----------
elements.unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  writeStorage(STORAGE_KEYS.unit, unit);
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

// Save button toggles: ☆ Save adds the city, ★ Saved removes it
elements.saveButton.addEventListener("click", () => {
  if (!currentPlace) return;
  if (isSaved(currentPlace)) {
    removeCity(currentPlace);
    showMessage(`Removed ${currentPlace.name} from saved cities.`);
  } else {
    saveCity(currentPlace);
    showMessage(`Saved ${currentPlace.name}.`);
  }
  render();
});

// One listener for all chips (event delegation), since chips are re-created on render
elements.savedList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const city = savedCities[Number(button.dataset.index)];
  if (!city) return;

  if (button.classList.contains("chip-remove")) {
    removeCity(city);
    showMessage(`Removed ${city.name} from saved cities.`);
    render();
    elements.cityInput.focus(); // the focused chip is gone, so move focus somewhere sensible
  } else {
    loadPlace(city);
  }
});

// ---------- Start ----------
// Open where the user left off: their unit and their last city
const storedUnit = readStorage(STORAGE_KEYS.unit, "C");
unit = storedUnit === "F" ? "F" : "C";

const lastPlace = readStorage(STORAGE_KEYS.lastPlace, null);

render();
if (isValidPlace(lastPlace)) {
  loadPlace(lastPlace);
} else {
  loadCity(DEFAULT_CITY);
}
