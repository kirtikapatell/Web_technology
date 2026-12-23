const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const state = {
  status: "loading",
  place: null,
  weather: null,
  unit: "C",
  recent: [],
  message: ""
};

const app = document.querySelector("#app");
const recentBox = document.querySelector("#recent");
const cityInput = document.querySelector("#cityInput");
const searchBtn = document.querySelector("#searchBtn");

try {
  const saved = JSON.parse(localStorage.getItem("recentCities"));
  if (Array.isArray(saved)) state.recent = saved;
} catch (e) {}

function weatherInfo(code) {
  if (code === 0) return ["☀️", "Clear sky"];
  if (code <= 2) return ["⛅", "Partly cloudy"];
  if (code === 3) return ["☁️", "Cloudy"];
  if (code <= 48) return ["🌫️", "Fog"];
  if (code <= 57) return ["🌦️", "Drizzle"];
  if (code <= 67) return ["🌧️", "Rain"];
  if (code <= 77) return ["❄️", "Snow"];
  if (code <= 82) return ["🌧️", "Rain showers"];
  if (code <= 86) return ["🌨️", "Snow showers"];
  return ["⛈️", "Thunderstorm"];
}

function temp(c) {
  if (state.unit === "F") return Math.round(c * 9 / 5 + 32);
  return Math.round(c);
}

function remember(name) {
  state.recent = state.recent.filter((n) => n !== name);
  state.recent.unshift(name);
  state.recent = state.recent.slice(0, 5);
  try {
    localStorage.setItem("recentCities", JSON.stringify(state.recent));
  } catch (e) {}
}

async function loadWeather(lat, lon, name, country) {
  state.status = "loading";
  render();

  try {
    const url = `${WEATHER_URL}?latitude=${lat}&longitude=${lon}`
      + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code"
      + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
      + "&timezone=auto";

    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    state.weather = await res.json();
    state.place = { name, country };
    state.status = "success";
    remember(name);
  } catch (error) {
    console.error(error);
    state.status = "error";
  } finally {
    render();
  }
}

async function searchCity(name) {
  name = name.trim();
  if (!name) {
    state.message = "Please type a city name.";
    render();
    return;
  }

  state.status = "loading";
  state.message = "";
  render();

  try {
    const res = await fetch(`${GEO_URL}?name=${encodeURIComponent(name)}&count=1`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (!data.results) {
      state.status = "notfound";
      render();
      return;
    }

    const city = data.results[0];
    await loadWeather(city.latitude, city.longitude, city.name, city.country || "");
  } catch (error) {
    console.error(error);
    state.status = "error";
    render();
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    state.message = "Your browser does not support location.";
    render();
    return;
  }
  state.status = "loading";
  render();

  navigator.geolocation.getCurrentPosition(
    (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude, "Your location", ""),
    () => {
      state.status = "error";
      state.message = "Location permission was denied.";
      render();
    }
  );
}

function render() {
  recentBox.innerHTML = state.recent
    .map((n) => `<button class="chip" data-city="${n}">${n}</button>`)
    .join("");

  if (state.status === "loading") {
    app.innerHTML = `<div class="msg">Loading weather...</div>`;
    return;
  }
  if (state.status === "error") {
    app.innerHTML = `<div class="msg">${state.message || "Could not load weather. Check your internet and try again."}</div>`;
    return;
  }
  if (state.status === "notfound") {
    app.innerHTML = `<div class="msg">No city found. Check the spelling.</div>`;
    return;
  }

  const w = state.weather;
  const [icon, text] = weatherInfo(w.current.weather_code);

  let days = "";
  for (let i = 0; i < w.daily.time.length; i++) {
    const d = new Date(w.daily.time[i] + "T00:00");
    const dayName = i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" });
    days += `
      <div class="day">
        <div>${dayName}</div>
        <div class="ic">${weatherInfo(w.daily.weather_code[i])[0]}</div>
        <div><b>${temp(w.daily.temperature_2m_max[i])}°</b> <span class="lo">${temp(w.daily.temperature_2m_min[i])}°</span></div>
        <div class="rain">${w.daily.precipitation_probability_max[i] ?? 0}% rain</div>
      </div>`;
  }

  app.innerHTML = `
    <div class="now">
      <div class="top">
        <div><h2 id="cityName"></h2><p id="countryName"></p></div>
        <button class="unit alt" id="unitBtn">Switch to °${state.unit === "C" ? "F" : "C"}</button>
      </div>
      <div class="temp-row">
        <div class="icon">${icon}</div>
        <div>
          <div class="temp">${temp(w.current.temperature_2m)}°${state.unit}</div>
          <div class="desc">${text}</div>
        </div>
      </div>
      <div class="details">
        <div>Feels like<b>${temp(w.current.apparent_temperature)}°</b></div>
        <div>Humidity<b>${w.current.relative_humidity_2m}%</b></div>
        <div>Wind<b>${Math.round(w.current.wind_speed_10m)} km/h</b></div>
      </div>
    </div>
    <h3>7-day forecast</h3>
    <div class="days">${days}</div>
  `;

  document.querySelector("#cityName").textContent = state.place.name;
  document.querySelector("#countryName").textContent = state.place.country;
}

searchBtn.addEventListener("click", () => searchCity(cityInput.value));
document.querySelector("#locBtn").addEventListener("click", useMyLocation);

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchCity(cityInput.value);
});

document.addEventListener("click", (e) => {
  if (e.target.id === "unitBtn") {
    state.unit = state.unit === "C" ? "F" : "C";
    render();
  }
  if (e.target.dataset.city) {
    cityInput.value = e.target.dataset.city;
    searchCity(e.target.dataset.city);
  }
});

searchCity("Delhi");