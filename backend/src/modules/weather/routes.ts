import { Router } from "express";
import { z } from "zod";

export const weatherRouter = Router();
const cache = new Map<string, { expiresAt: number; value: unknown }>();

function readCache(key: string) {
  const entry = cache.get(key);
  if (!entry || entry.expiresAt <= Date.now()) { cache.delete(key); return null; }
  return { value: entry.value, cached: true };
}

async function fetchJson(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("Weather provider unavailable");
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

weatherRouter.get("/search", async (req, res) => {
  const query = z.string().trim().min(2).parse(req.query.query);
  const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&countryCode=PK`);
  res.json({ success: true, data: data.results || [], message: "Locations retrieved" });
});

weatherRouter.get("/current", async (req, res) => {
  const input = z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180), city: z.string().optional() }).parse(req.query);
  const key = `current:${input.lat}:${input.lon}`;
  const cached = readCache(key);
  if (cached) return res.json({ success: true, data: { ...cached.value as object, source: "Open-Meteo", cacheStatus: "cached" }, message: "Current weather retrieved" });
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${input.lat}&longitude=${input.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FKarachi`;
  const data = await fetchJson(url) as { current: Record<string, unknown> };
  const value = { location: { city: input.city || null, latitude: input.lat, longitude: input.lon }, current: data.current, source: "Open-Meteo", cacheStatus: "live" };
  cache.set(key, { expiresAt: Date.now() + 10 * 60 * 1000, value });
  res.json({ success: true, data: value, message: "Current weather retrieved" });
});

weatherRouter.get("/forecast", async (req, res) => {
  const input = z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180), city: z.string().optional() }).parse(req.query);
  const key = `forecast:${input.lat}:${input.lon}`;
  const cached = readCache(key);
  if (cached) return res.json({ success: true, data: { ...cached.value as object, source: "Open-Meteo", cacheStatus: "cached" }, message: "Weather forecast retrieved" });
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${input.lat}&longitude=${input.lon}&hourly=temperature_2m,precipitation_probability,relative_humidity_2m,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,uv_index_max&timezone=Asia%2FKarachi&forecast_days=7`;
  const data = await fetchJson(url);
  const value = { location: { city: input.city || null, latitude: input.lat, longitude: input.lon }, forecast: data, source: "Open-Meteo", cacheStatus: "live" };
  cache.set(key, { expiresAt: Date.now() + 15 * 60 * 1000, value });
  res.json({ success: true, data: value, message: "Weather forecast retrieved" });
});
