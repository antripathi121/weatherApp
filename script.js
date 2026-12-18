// Weather Dashboard: week 1 is layout only.
// Next week this file will fetch real weather data and fill in
// .current-temp, .current-city, .forecast-card and the other elements.

const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the page from reloading
  const city = cityInput.value.trim();
  console.log(`Search requested for: ${city}`);
});
