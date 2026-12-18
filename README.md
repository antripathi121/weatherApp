# Weather Dashboard

The static layout for a weather app, built with semantic HTML and CSS (flexbox and CSS variables). It shows sample data for now. Live weather data comes in a later step.

## Features

- A city search form with a labelled input and a Search button
- A current-weather card showing city, date, temperature, conditions, wind, humidity and feels-like temperature
- A 7-day forecast row with day, icon and max/min temperatures
- Emoji weather icons, so the page needs no image files
- On small screens the forecast row scrolls sideways (`overflow-x: auto`)

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, current-weather sample data and the forecast card `<template>` |
| `style.css` | Layout, colours and spacing, set through CSS variables |
| `script.js` | Builds the 7 forecast cards from the template and handles the search form (will fetch real data later) |

## Run it

No build step is needed. Open `index.html` in a browser.
