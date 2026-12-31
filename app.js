const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const button = document.getElementById("search-btn");
const status = document.getElementById("status");
const currentCard = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast-section");
const forecastGrid = document.getElementById("forecast-grid");

const weatherCodes = {
    0: "Clear",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Cloudy",
    45: "Fog",
    48: "Fog",
    51: "Drizzle",
    53: "Drizzle",
    55: "Drizzle",
    61: "Rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Rain showers",
    82: "Heavy showers",
    95: "Thunderstorm",
    96: "Thunderstorm",
    99: "Thunderstorm"
};

async function findCity(name) {
    const url = "https://geocoding-api.open-meteo.com/v1/search?count=1&name="
        + encodeURIComponent(name);

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Try another name.");
    }

    return data.results[0];
}

async function getWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=5&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not load the forecast.");
    }

    return await response.json();
}

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = input.value.trim();

    currentCard.hidden = true;
    forecastSection.hidden = true;

    if (!name) {
        status.textContent = "Please enter a city name.";
        return;
    }

    status.textContent = "Loading weather...";
    button.disabled = true;

    try {
        const city = await findCity(name);
        const weather = await getWeather(city.latitude, city.longitude);

        renderWeather(city, weather);
        status.textContent = "";
    } catch (error) {
        status.textContent = error instanceof TypeError
            ? "Network problem. Check your internet connection."
            : error.message;
    } finally {
        button.disabled = false;
    }
});
function renderWeather(city, weather) {
    currentCard.innerHTML = "";
    forecastGrid.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = `${city.name}, ${city.country || ""}`;

    const temperature = document.createElement("h3");
    temperature.textContent = `${weather.current.temperature_2m}°C`;

   const condition = document.createElement("p");
condition.textContent =
    getWeatherIcon(weather.current.weather_code) + " " +
    (weatherCodes[weather.current.weather_code] || "Unknown");

    currentCard.append(heading, temperature, condition);
    currentCard.hidden = false;

    weather.daily.time.forEach(function (date, index) {
        const card = document.createElement("article");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = new Date(date + "T12:00:00")
            .toLocaleDateString("en-IN", { weekday: "short" });

       const description = document.createElement("p");
description.textContent =
    getWeatherIcon(weather.daily.weather_code[index]) + " " +
    (weatherCodes[weather.daily.weather_code[index]] || "Unknown");

        const temp = document.createElement("p");
        temp.textContent =
            `Max: ${weather.daily.temperature_2m_max[index]}°C | ` +
            `Min: ${weather.daily.temperature_2m_min[index]}°C`;

        card.append(day, description, temp);
        forecastGrid.appendChild(card);
    });

    forecastSection.hidden = false;

    try {
        localStorage.setItem("lastCity", city.name);
    } catch (error) {
        console.warn("Unable to save the last city.");
    }
}
try {
    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        input.value = lastCity;
        form.requestSubmit();
    }
} catch (error) {
    console.warn("Local storage is unavailable.");
}
function getWeatherIcon(code) {
    if (code === 0) return "☀️";
    if (code <= 2) return "🌤️";
    if (code === 3) return "☁️";
    if (code <= 48) return "🌫️";
    if (code <= 57) return "🌦️";
    if (code <= 67) return "🌧️";
    if (code <= 77) return "❄️";
    if (code <= 82) return "🌧️";
    if (code <= 86) return "🌨️";
    if (code >= 95) return "⛈️";

    return "🌡️";
}