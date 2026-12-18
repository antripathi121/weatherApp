// Weather Dashboard
// The forecast cards are built from one <template> in index.html.
// Later, the sample data below will be replaced with real API data.

// ---------- Sample data (Kanpur, December) ----------
const sampleForecast = [
  { day: "Sat", icon: "🌫️", condition: "Foggy",         max: 20, min: 8 },
  { day: "Sun", icon: "🌤️", condition: "Mostly sunny",  max: 22, min: 9 },
  { day: "Mon", icon: "☀️", condition: "Sunny",         max: 23, min: 9 },
  { day: "Tue", icon: "⛅", condition: "Partly cloudy", max: 21, min: 10 },
  { day: "Wed", icon: "🌫️", condition: "Foggy",         max: 19, min: 7 },
  { day: "Thu", icon: "🌫️", condition: "Foggy",         max: 18, min: 7 },
  { day: "Fri", icon: "☀️", condition: "Sunny",         max: 21, min: 8 },
];

// ---------- Forecast cards ----------
const forecastList = document.getElementById("forecast-list");
const cardTemplate = document.getElementById("forecast-card-template");

// Build one card from the template and fill it with a day's data
function createForecastCard(forecast) {
  const card = cardTemplate.content.cloneNode(true);

  card.querySelector(".forecast-day").textContent = forecast.day;

  const icon = card.querySelector(".forecast-icon");
  icon.textContent = forecast.icon;
  icon.setAttribute("aria-label", forecast.condition);

  card.querySelector(".forecast-max").textContent = `${forecast.max}°`;
  card.querySelector(".forecast-min").textContent = `${forecast.min}°`;

  return card;
}

// Replace whatever is in the list with one card per day
function renderForecast(days) {
  forecastList.replaceChildren(...days.map(createForecastCard));
}

renderForecast(sampleForecast);

// ---------- Search ----------
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const city = cityInput.value.trim();
  console.log(`Search requested for: ${city}`);
});
