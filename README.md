# Weather Dashboard

A weather dashboard built with HTML, CSS and plain JavaScript. The whole page is rendered from a JavaScript data object, so it is ready to switch to a real weather API. For now it shows sample data for Kanpur, India.

## Features

- **Data-driven rendering:** the current-weather card and the 7-day forecast are filled from a `sampleWeather` object. Change a value in it and refresh the page to see the change.
- **°C / °F toggle:** temperatures are stored in Celsius and converted only when they are displayed, so values never drift.
- **City search:** rejects empty input with a message and, for now, shows the typed city on the card.
- **Weather emojis:** `getWeatherEmoji()` maps conditions such as `sunny`, `cloudy` and `rain` to an emoji, so the page needs no image files.
- **Weather backgrounds:** the page background changes with the current condition (sunny, cloudy or rainy).
- **Responsive:** on small screens the forecast row scrolls sideways.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and the forecast card `<template>` (no hard-coded weather data) |
| `style.css` | Layout, colours and spacing, set through CSS variables |
| `script.js` | Sample data, helper functions, rendering, the unit toggle and the search form |

## Key functions in `script.js`

| Function | What it does |
| --- | --- |
| `renderCurrent(data)` | Fills the current-weather card |
| `renderForecast(days)` | Builds one forecast card per day from the template |
| `getWeatherEmoji(condition)` | Returns the emoji for a condition |
| `toFahrenheit(c)` | Converts Celsius to Fahrenheit |
| `formatTemp(celsius)` | Shows a temperature in the selected unit, rounded |

## Run it

No build step is needed. Open `index.html` in a browser.
