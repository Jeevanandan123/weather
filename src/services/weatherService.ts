import axios from 'axios';
import { OPEN_WEATHER_API_KEY } from '@env';

type CurrentWeather = { tempC: number; condition: string };

const http = axios.create({ timeout: 10000 });

export async function fetchCurrentWeather(lat: number, lon: number): Promise<CurrentWeather> {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPEN_WEATHER_API_KEY}&units=metric`;
  try {
    console.log('OPEN_WEATHER_API_KEY--->', OPEN_WEATHER_API_KEY);
    const { data } = await http.get(url);
    console.log('[Weather] data--->', data);
    const tempC = data?.main?.temp ?? 0;
    const condition = data?.weather?.[0]?.main ?? 'Unknown';
    return { tempC, condition };
  } catch (err: any) {
    if (!err.response) {
      throw new Error('Network error fetching weather. Check connection.');
    }
    throw err;
  }
}

type ForecastDay = { date: string; tempC: number; condition: string };

export async function fetchForecast(lat: number, lon: number): Promise<ForecastDay[]> {
  const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OPEN_WEATHER_API_KEY}&units=metric`;
  const { data } = await http.get(url);
  console.log('[Weather] data ForecastDay--->', data);
  
  // Group 3-hourly into daily simple summary (midday point)
  const byDate: Record<string, { tempSum: number; count: number; condition: string }> = {};
  for (const entry of data.list as any[]) {
    const dt = new Date(entry.dt * 1000);
    const dayKey = dt.toISOString().slice(0, 10);
    if (!byDate[dayKey]) byDate[dayKey] = { tempSum: 0, count: 0, condition: entry.weather?.[0]?.main ?? 'Unknown' };
    byDate[dayKey].tempSum += entry.main?.temp ?? 0;
    byDate[dayKey].count += 1;
  }
  const days = Object.keys(byDate).slice(0, 5).map(date => ({
    date,
    tempC: byDate[date].tempSum / Math.max(1, byDate[date].count),
    condition: byDate[date].condition,
  }));
  return days;
}


