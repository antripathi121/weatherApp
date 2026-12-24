# Weather Dashboard

A weather dashboard built with HTML, CSS and plain JavaScript. Search any city to see its current weather, today's hourly temperatures and a 7-day forecast, using live data from the free [Open-Meteo API](https://open-meteo.com/) (no API key needed). Save your favourite cities and the app remembers them.

**🌐 Live demo: https://antripathi121.github.io/weatherApp/**

![Weather Dashboard on desktop](screenshots/desktop.png)

<img src="screenshots/mobile.png" alt="Weather Dashboard on a phone" width="260">

## Features

- **Live weather for any city:** two chained API calls turn a city name into coordinates, then coordinates into weather.
- **Saved cities:** save a city with ☆ Save and reopen it with one click from its chip. Chips load straight from stored coordinates (no second lookup). The same city can't be saved twice; it's matched by name or by coordinates within about 5 km.
- **Remembers where you left off:** saved cities, the last city you viewed and your °C/°F choice are kept in `localStorage`, so they're still there after you close the browser.
- **Hourly chart:** today's temperature by hour as a CSS column chart, with a tooltip on hover and a hidden table for screen readers. On a phone it scrolls to the current hour.
- **Use my location:** gets weather for where you are with `navigator.geolocation`. The place name comes from [BigDataCloud](https://www.bigdatacloud.com/)'s free reverse-geocoding API.
- **°C / °F toggle:** temperatures are stored in Celsius and converted only when they are displayed.
- **Clear feedback:** a loading message, "City not found", a friendly network error, and a prompt for empty searches.
- **Weather emojis and backgrounds:** weather codes map to emojis, and the page colour follows the weather (sunny, cloudy, rainy or night).
- **Responsive and accessible:** works down to 320px wide with no sideways scrolling, every control is a real button you can reach with the keyboard, and focus outlines are clearly visible.

## How it works

```
city name ──getCoordinates()──▶ latitude/longitude ──getWeather()──▶ raw JSON
                  ▲                                                      │
   saved city / last city skip this step       toWeatherData() ◀─────────┘
                                                      │
                     renderCurrent() + renderHourly() + renderForecast()
```

`toWeatherData()` converts the API response into the app's own data shape, so the render functions don't depend on the API's field names.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and the forecast card `<template>` |
| `style.css` | Layout, colours, spacing (CSS variables) and media queries for phones |
| `script.js` | API calls, data conversion, rendering, saved cities and `localStorage` |

## Run it locally

No build step is needed. Open `index.html` in a browser.

## Deploy

The site is hosted on GitHub Pages from the `main` branch (Settings → Pages → Deploy from a branch → `main` / root).

## Privacy

Saved cities and settings stay in your own browser (`localStorage`). Your location is only used after you click **Use my location** and allow it. The coordinates are then sent to Open-Meteo (for the weather) and BigDataCloud (for the place name).

Weather data by [Open-Meteo.com](https://open-meteo.com/).
