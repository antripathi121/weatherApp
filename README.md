# Weather Dashboard

A weather dashboard built with HTML, CSS and plain JavaScript. Search any city to see its current weather and 7-day forecast, using live data from the free [Open-Meteo API](https://open-meteo.com/) (no API key needed).

## Features

- **Live weather for any city:** two chained API calls turn a city name into coordinates, then coordinates into weather.
- **Use my location:** gets weather for where you are with `navigator.geolocation`, skipping the city lookup.
- **°C / °F toggle:** temperatures are stored in Celsius and converted only when they are displayed.
- **Clear feedback:** a loading message while data is fetched, "City not found" for unknown cities, a friendly message for network errors, and a prompt for empty searches.
- **Weather emojis:** Open-Meteo weather codes are mapped to emojis and labels, with a moon for clear nights.
- **Weather backgrounds:** the page colour changes with the current condition (sunny, cloudy, rainy or night).
- **Responsive:** on small screens the forecast row scrolls sideways.

## How it works

```
city name ──getCoordinates()──▶ latitude/longitude ──getWeather()──▶ raw JSON
                                                                         │
                       renderCurrent() + renderForecast() ◀──toWeatherData()
```

`toWeatherData()` converts the API response into the app's own data shape, so the render functions don't depend on the API's field names.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and the forecast card `<template>` |
| `style.css` | Layout, colours and spacing, set through CSS variables |
| `script.js` | API calls, data conversion, rendering, unit toggle, search and location |

## Run it

No build step is needed. Open `index.html` in a browser.

Weather data by [Open-Meteo.com](https://open-meteo.com/).
