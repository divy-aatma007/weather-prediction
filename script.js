const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const statusMsg = document.getElementById("status-msg");
const weatherContent = document.getElementById("weather-content");

const weatherCodeMap = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Severe thunderstorm"
};

function getWeatherText(code) {
  return weatherCodeMap[code] || "Cloudy";
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
}

async function fetchWeatherByCity(city) {
  statusMsg.textContent = "Loading weather data...";
  statusMsg.classList.remove("error");

  try {
    // Step 1: Convert city name to coordinates using Open-Meteo Geocoding API
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("City not found. Please check the spelling and try again.");
    }

    const location = geoData.results[0];
    const { latitude, longitude, name, country, admin1 } = location;

    // Step 2: Fetch current weather and 7-day forecast
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);
    const weatherData = await weatherRes.json();

    renderWeather(name, admin1, country, weatherData);
    statusMsg.textContent = "";
    weatherContent.classList.remove("hidden");
  } catch (err) {
    weatherContent.classList.add("hidden");
    statusMsg.textContent = err.message || "Something went wrong while fetching weather.";
    statusMsg.classList.add("error");
  }
}

function renderWeather(city, state, country, data) {
  const current = data.current;
  const daily = data.daily;

  const placeParts = [city, state, country].filter(Boolean);
  document.getElementById("city-name").textContent = placeParts.join(", ");

  const today = new Date();
  document.getElementById("current-date").textContent = today.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  document.getElementById("current-temp").textContent = Math.round(current.temperature_2m);
  document.getElementById("weather-desc").textContent = getWeatherText(current.weather_code);
  document.getElementById("feels-like").textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById("humidity").textContent = `${current.relative_humidity_2m}%`;
  document.getElementById("wind-speed").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById("rain-prob").textContent = `${daily.precipitation_probability_max[0] ?? 0}%`;

  const forecastList = document.getElementById("forecast-list");
  forecastList.innerHTML = "";

  for (let i = 0; i < daily.time.length; i++) {
    const dayCard = document.createElement("div");
    dayCard.className = "forecast-day";

    const dayLabel = i === 0 ? "Today" : formatDate(daily.time[i]);
    const condText = getWeatherText(daily.weather_code[i]);
    const maxTemp = Math.round(daily.temperature_2m_max[i]);
    const minTemp = Math.round(daily.temperature_2m_min[i]);
    const rainChance = daily.precipitation_probability_max[i] ?? 0;

    dayCard.innerHTML = `
      <div class="day-name">${dayLabel}</div>
      <div class="day-cond">${condText}</div>
      <div class="day-temps">${maxTemp}° / ${minTemp}°C</div>
      <div class="day-rain">Rain: ${rainChance}%</div>
    `;

    forecastList.appendChild(dayCard);
  }
}

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    fetchWeatherByCity(city);
  }
});

// Load default city on first open
fetchWeatherByCity("Indore");
