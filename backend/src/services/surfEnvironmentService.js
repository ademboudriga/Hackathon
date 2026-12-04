/**
 * surfEnvironmentService.js — Conditions environnementales (Open-Meteo).
 * -----------------------------------------------------------------------------
 * Utilise les API publiques Open-Meteo (AUCUNE CLÉ REQUISE) :
 *   - Prévisions météo   : https://api.open-meteo.com/v1/forecast
 *   - Conditions marines : https://marine-api.open-meteo.com/v1/marine
 *
 * Si le réseau est indisponible, bascule automatiquement en MODE DÉMO avec des
 * données SIMULÉES explicitement marquées (isDemo=true, source="simulée").
 */
'use strict';

const config = require('../config/env');

const WEATHER_CODES = {
  0: 'Ciel dégagé', 1: 'Peu nuageux', 2: 'Partiellement nuageux', 3: 'Couvert',
  45: 'Brouillard', 48: 'Brouillard givrant', 51: 'Bruine légère', 53: 'Bruine',
  55: 'Bruine dense', 61: 'Pluie faible', 63: 'Pluie modérée', 65: 'Pluie forte',
  71: 'Neige faible', 73: 'Neige', 75: 'Neige forte', 80: 'Averses faibles',
  81: 'Averses', 82: 'Averses fortes', 95: 'Orage', 96: 'Orage grêle', 99: 'Orage violent'
};

/** Arrondi à une décimale (utilisé par le mode démo). */
function round1(v) { return Math.round(Number(v) * 10) / 10; }

/** Convertit une valeur Open-Meteo en nombre fini, sinon null. */
function num(v) {
  const n = Number(v);
  return v == null || Number.isNaN(n) ? null : n;
}

async function fetchJson(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Données simulées utilisées si les API sont indisponibles. */
function demoEnvironment(lat, lon, spot) {
  return {
    isDemo: true,
    source: 'Données simulées (API indisponible)',
    spot: spot || config.surf.spot,
    latitude: lat,
    longitude: lon,
    updatedAt: new Date().toISOString(),
    weather: {
      airTemperature: 19.5,
      weatherCode: 2,
      weatherLabel: WEATHER_CODES[2],
      windSpeed: 14,
      windDirection: 280,
      uvIndex: 6
    },
    marine: {
      waveHeight: 1.2,
      wavePeriod: 9,
      waterTemperature: 17.5
    },
    surfCondition: null,
    safety: null
  };
}

/** Calcule une évaluation des conditions de surf + conseils de sécurité. */
function evaluate(env) {
  const uv = env.weather.uvIndex ?? 0;
  const wind = env.weather.windSpeed ?? 0;
  const wave = env.marine.waveHeight ?? 0;
  const water = env.marine.waterTemperature ?? null;

  let level = 'bonnes';
  const notes = [];
  if (wave < 0.5) { level = 'faibles'; notes.push('Vagues très petites : pratique limitée.'); }
  else if (wave > 2.5) { level = 'dangereuses'; notes.push('Vagues importantes : réservé aux surfeurs expérimentés.'); }
  else if (wave > 1.5) { level = 'exigeantes'; notes.push('Vagues soutenues : niveau intermédiaire à expert recommandé.'); }

  if (wind > 35) { level = 'dangereuses'; notes.push('Vent fort : conditions dangereuses.'); }
  else if (wind > 25) { notes.push('Vent soutenu : conditions pouvant se dégrader.'); }

  env.surfCondition = { level, waveHeight: wave, windSpeed: wind, notes };

  // Conseils de sécurité.
  const alerts = [];
  if (uv >= 8) alerts.push({ type: 'uv', severity: 'high', message: `Indice UV très élevé (${uv}) : crème solaire SPF 50+, lycra anti-UV et chapeau indispensables.` });
  else if (uv >= 6) alerts.push({ type: 'uv', severity: 'medium', message: `Indice UV élevé (${uv}) : protection solaire recommandée.` });
  else if (uv >= 3) alerts.push({ type: 'uv', severity: 'low', message: `Indice UV modéré (${uv}) : protection solaire conseillée.` });

  if (wind >= 30) alerts.push({ type: 'wind', severity: 'high', message: `Vent fort (${wind} km/h) : prudence et vérifiez les drapeaux de baignade.` });
  if (env.weather.weatherCode >= 95) alerts.push({ type: 'storm', severity: 'high', message: 'Orage en cours : ne pas se mettre à l\'eau.' });
  if (water != null && water < 15) alerts.push({ type: 'water', severity: 'medium', message: `Eau à ${water}°C : combinaison intégrale 4/3 ou 5/4 recommandée (risque d'hypothermie).` });
  else if (water != null && water < 18) alerts.push({ type: 'water', severity: 'low', message: `Eau à ${water}°C : combinaison 3/2 conseillée.` });

  alerts.push({ type: 'general', severity: 'info', message: 'Surfez dans une zone surveillée, ne surfez jamais seul et respectez les priorités dans le line-up.' });

  env.safety = { alerts };
  return env;
}

/**
 * Récupère les conditions environnementales pour des coordonnées données.
 * @returns {Promise<object>}
 */
async function getEnvironment(lat, lon, spot) {
  const latitude = lat != null ? lat : config.surf.lat;
  const longitude = lon != null ? lon : config.surf.lon;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,uv_index&timezone=auto`;
  const marineUrl =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}` +
    `&current=wave_height,wave_period,sea_surface_temperature&timezone=auto`;

  try {
    const [w, m] = await Promise.all([
      fetchJson(weatherUrl),
      fetchJson(marineUrl).catch(() => null)
    ]);

    const c = (w && w.current) || {};
    const mc = (m && m.current) || {};
    const env = {
      isDemo: false,
      source: 'Open-Meteo (données réelles)',
      spot: spot || config.surf.spot,
      latitude,
      longitude,
      updatedAt: new Date().toISOString(),
      weather: {
        airTemperature: c.temperature_2m ?? null,
        weatherCode: c.weather_code ?? null,
        weatherLabel: WEATHER_CODES[c.weather_code] || 'Inconnu',
        windSpeed: c.wind_speed_10m ?? null,
        windDirection: c.wind_direction_10m ?? null,
        uvIndex: c.uv_index ?? null
      },
      marine: {
        waveHeight: mc.wave_height ?? null,
        wavePeriod: mc.wave_period ?? null,
        waterTemperature: mc.sea_surface_temperature ?? null
      }
    };
    return evaluate(env);
  } catch (err) {
    return evaluate(demoEnvironment(latitude, longitude, spot));
  }
}

/**
 * Prévision horaire simulée (mode démo) si les API sont indisponibles.
 * Les valeurs varient doucement et de façon déterministe : AUCUNE donnée réelle
 * n'est revendiquée, la réponse porte isDemo=true et est étiquetée « Démonstration ».
 */
function demoForecast(lat, lon, spot) {
  const base = demoEnvironment(lat, lon, spot);
  const anchor = new Date();
  anchor.setMinutes(0, 0, 0);
  const hours = [];
  for (let i = 0; i < 24; i += 1) {
    const t = new Date(anchor.getTime() + i * 3600 * 1000);
    const swell = Math.sin((i / 24) * Math.PI * 2);
    hours.push({
      time: t.toISOString().slice(0, 16),
      weather: {
        airTemperature: round1(base.weather.airTemperature + swell * 1.5),
        weatherCode: base.weather.weatherCode,
        weatherLabel: base.weather.weatherLabel,
        windSpeed: round1(Math.max(0, base.weather.windSpeed + swell * 4)),
        windDirection: base.weather.windDirection,
        uvIndex: Math.max(0, Math.round(base.weather.uvIndex - Math.max(0, i - 11) * 0.35))
      },
      marine: {
        waveHeight: round1(Math.max(0.2, base.marine.waveHeight + swell * 0.3)),
        wavePeriod: round1(Math.max(4, base.marine.wavePeriod + swell)),
        waterTemperature: base.marine.waterTemperature
      }
    });
  }
  return {
    isDemo: true,
    source: 'Données simulées (API indisponible)',
    spot: base.spot,
    latitude: lat,
    longitude: lon,
    updatedAt: new Date().toISOString(),
    hours
  };
}

/**
 * Récupère la prévision heure par heure (météo + marine) sur ~24 h.
 * @param {number} [lat]
 * @param {number} [lon]
 * @param {string} [spot]
 * @returns {Promise<{isDemo:boolean, source:string, spot:string, hours:Array}>}
 */
async function getHourlyForecast(lat, lon, spot) {
  const latitude = lat != null ? lat : config.surf.lat;
  const longitude = lon != null ? lon : config.surf.lon;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    '&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,uv_index' +
    '&timezone=auto&forecast_days=2';
  const marineUrl =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}` +
    '&hourly=wave_height,wave_period,sea_surface_temperature' +
    '&timezone=auto&forecast_days=2';

  try {
    const [w, m] = await Promise.all([
      fetchJson(weatherUrl),
      fetchJson(marineUrl).catch(() => null)
    ]);

    const wh = (w && w.hourly) || {};
    const times = wh.time || [];
    if (!times.length) return demoForecast(latitude, longitude, spot);

    const mh = (m && m.hourly) || {};
    const marineIndex = new Map();
    (mh.time || []).forEach((t, i) => marineIndex.set(t, i));

    // Décale sur les « prochaines » 24 h à l'heure locale du spot.
    const offset = (w.utc_offset_seconds || 0) * 1000;
    const nowLocalIso = new Date(Date.now() + offset).toISOString().slice(0, 16);
    let startIndex = times.findIndex((t) => t >= nowLocalIso);
    if (startIndex < 0) startIndex = 0;

    const hours = [];
    for (let i = startIndex; i < times.length && hours.length < 24; i += 1) {
      const t = times[i];
      const mi = marineIndex.has(t) ? marineIndex.get(t) : -1;
      hours.push({
        time: t,
        weather: {
          airTemperature: num(wh.temperature_2m && wh.temperature_2m[i]),
          weatherCode: num(wh.weather_code && wh.weather_code[i]),
          weatherLabel: WEATHER_CODES[wh.weather_code && wh.weather_code[i]] || 'Inconnu',
          windSpeed: num(wh.wind_speed_10m && wh.wind_speed_10m[i]),
          windDirection: num(wh.wind_direction_10m && wh.wind_direction_10m[i]),
          uvIndex: num(wh.uv_index && wh.uv_index[i])
        },
        marine: mi >= 0 ? {
          waveHeight: num(mh.wave_height && mh.wave_height[mi]),
          wavePeriod: num(mh.wave_period && mh.wave_period[mi]),
          waterTemperature: num(mh.sea_surface_temperature && mh.sea_surface_temperature[mi])
        } : { waveHeight: null, wavePeriod: null, waterTemperature: null }
      });
    }

    return {
      isDemo: false,
      source: 'Open-Meteo (données réelles)',
      spot: spot || config.surf.spot,
      latitude,
      longitude,
      updatedAt: new Date().toISOString(),
      hours
    };
  } catch (err) {
    return demoForecast(latitude, longitude, spot);
  }
}

module.exports = { getEnvironment, getHourlyForecast, WEATHER_CODES };
