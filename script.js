// Weather Dashboard
// Everything on the page is rendered from the sampleWeather object.
// Temperatures are always stored in Celsius and only converted when shown.

// ---------- Sample data (Kanpur, December) ----------
const sampleWeather = {
  current: {
    city: "Kanpur, India",
    date: "2026-12-19",
    tempC: 21,
    feelsLikeC: 20,
    condition: "mostly-sunny",
    windKph: 6,
    humidity: 72,
  },
  daily: [
    { date: "2026-12-20", condition: "fog",           maxC: 20, minC: 8 },
    { date: "2026-12-21", condition: "mostly-sunny",  maxC: 22, minC: 9 },
    { date: "2026-12-22", condition: "sunny",         maxC: 23, minC: 9 },
    { date: "2026-12-23", condition: "partly-cloudy", maxC: 21, minC: 10 },
    { date: "2026-12-24", condition: "cloudy",        maxC: 19, minC: 8 },
    { date: "2026-12-25", condition: "rain",          maxC: 17, minC: 9 },
    { date: "2026-12-26", condition: "sunny",         maxC: 21, minC: 8 },
  ],
};

// ---------- Conditions ----------
// theme picks the page background (see body[data-theme] in style.css)
const CONDITIONS = {
  "sunny":         { emoji: "☀️", label: "Sunny",         theme: "sunny" },
  "mostly-sunny":  { emoji: "🌤️", label: "Mostly sunny",  theme: "sunny" },
  "partly-cloudy": { emoji: "⛅", label: "Partly cloudy", theme: "cloudy" },
  "cloudy":        { emoji: "☁️", label: "Cloudy",        theme: "cloudy" },
  "fog":           { emoji: "🌫️", label: "Foggy",         theme: "cloudy" },
  "rain":          { emoji: "🌧️", label: "Rain",          theme: "rainy" },
  "storm":         { emoji: "⛈️", label: "Thunderstorms", theme: "rainy" },
};

function getCondition(condition) {
  const key = String(condition).trim().toLowerCase();
  return CONDITIONS[key] ?? { emoji: "🌡️", label: condition, theme: "default" };
}

function getWeatherEmoji(condition) {
  return getCondition(condition).emoji;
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
};

function renderCurrent(data) {
  const condition = getCondition(data.condition);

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
  elements.wind.textContent = `${data.windKph} km/h`;
  elements.humidity.textContent = `${data.humidity}%`;
  elements.feels.textContent = formatTemp(data.feelsLikeC);

  // Stretch goal: background colour follows the current condition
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

function render() {
  renderCurrent(sampleWeather.current);
  renderForecast(sampleWeather.daily);
  elements.unitToggle.textContent = `Switch to °${unit === "C" ? "F" : "C"}`;
}

// ---------- Unit toggle ----------
elements.unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  render();
});

// ---------- Search ----------
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchMessage = document.getElementById("search-message");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const city = cityInput.value.trim();

  if (city === "") {
    searchMessage.textContent = "Please enter a city name.";
    cityInput.setAttribute("aria-invalid", "true");
    cityInput.focus();
    return;
  }

  searchMessage.textContent = "";
  cityInput.removeAttribute("aria-invalid");

  // For now, just show the typed city on the card (real data comes later)
  sampleWeather.current.city = city;
  render();
});

render();
