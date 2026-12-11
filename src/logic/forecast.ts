import type { City } from './cities';

export const API = 'https://api.open-meteo.com/v1/forecast';
export const DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_probability_max',
] as const;
export const HOURLY = ['temperature_2m'] as const;
export const DAYS = 16;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface HourlyPoint {
  time: string;
  temp: number;
}

export interface ForecastDay {
  day: string;
  code: number;
  max: number;
  min: number;
  rain: number | null;
  hourly?: HourlyPoint[];
}

interface OpenMeteoDaily {
  time?: unknown;
  weather_code?: unknown;
  temperature_2m_max?: unknown;
  temperature_2m_min?: unknown;
  precipitation_probability_max?: unknown;
}

interface OpenMeteoHourly {
  time?: unknown;
  temperature_2m?: unknown;
}

interface OpenMeteoResponse {
  daily?: OpenMeteoDaily;
  hourly?: OpenMeteoHourly;
}

export function forecastUrl(city: City): string {
  const params = [
    `latitude=${city.latitude}`,
    `longitude=${city.longitude}`,
    `daily=${DAILY.join(',')}`,
    `hourly=${HOURLY.join(',')}`,
    'timezone=auto',
    `forecast_days=${DAYS}`,
  ];
  return `${API}?${params.join('&')}`;
}

export function parseForecast(json: unknown): ForecastDay[] {
  const data = json as OpenMeteoResponse | null | undefined;
  const daily = data?.daily;
  if (!daily || !Array.isArray(daily.time)) {
    throw new Error('The forecast came back in a shape the app does not know.');
  }

  const len = daily.time.length;
  const codes = daily.weather_code;
  const maxes = daily.temperature_2m_max;
  const mins = daily.temperature_2m_min;
  const rains = daily.precipitation_probability_max;

  if (
    !Array.isArray(codes) ||
    !Array.isArray(maxes) ||
    !Array.isArray(mins) ||
    !Array.isArray(rains) ||
    codes.length < len ||
    maxes.length < len ||
    mins.length < len ||
    rains.length < len
  ) {
    throw new Error('The forecast came back in a shape the app does not know.');
  }

  const hourlyByDay = new Map<string, HourlyPoint[]>();
  const hourly = data?.hourly;
  if (
    hourly &&
    Array.isArray(hourly.time) &&
    Array.isArray(hourly.temperature_2m) &&
    hourly.temperature_2m.length >= hourly.time.length
  ) {
    for (let i = 0; i < hourly.time.length; i += 1) {
      const iso = String(hourly.time[i]);
      const tempVal = Number(hourly.temperature_2m[i]);
      if (!Number.isFinite(tempVal)) continue;
      const [dayPart, timePart = '00:00'] = iso.split('T');
      const list = hourlyByDay.get(dayPart) ?? [];
      list.push({ time: timePart.slice(0, 5), temp: Math.round(tempVal * 10) / 10 });
      hourlyByDay.set(dayPart, list);
    }
  }

  return daily.time.map((day, i) => {
    const dayStr = String(day);
    const dayHourly = hourlyByDay.get(dayStr);
    return {
      day: dayStr,
      code: Number(codes[i]),
      max: Math.round(Number(maxes[i])),
      min: Math.round(Number(mins[i])),
      rain: rains[i] === null || rains[i] === undefined ? null : Number(rains[i]),
      ...(dayHourly && dayHourly.length > 0 ? { hourly: dayHourly } : {}),
    };
  });
}

export function parseOpenMeteoCsv(csvText: string): ForecastDay[] {
  const lines = csvText.split(/\r?\n/).map((line) => line.trim());
  const headerIdx = lines.findIndex((line) => line.startsWith('time,'));
  if (headerIdx === -1) {
    throw new Error('The CSV forecast is missing a time header.');
  }

  const byDay = new Map<string, HourlyPoint[]>();
  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;
    const [iso, rawTemp] = line.split(',');
    const temp = Number(rawTemp);
    if (!iso || !Number.isFinite(temp)) continue;
    const [dayPart, timePart = '00:00'] = iso.split('T');
    const list = byDay.get(dayPart) ?? [];
    list.push({ time: timePart.slice(0, 5), temp: Math.round(temp * 10) / 10 });
    byDay.set(dayPart, list);
  }

  return Array.from(byDay.entries()).map(([day, points]) => {
    const temps = points.map((p) => p.temp);
    return {
      day,
      code: -1,
      max: Math.round(Math.max(...temps)),
      min: Math.round(Math.min(...temps)),
      rain: null,
      hourly: points,
    };
  });
}

function parseUtcDate(dateStr: string): Date {
  const [year, month, date] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date));
}

export function dayLabel(day: string, today: string): string {
  const dayDate = parseUtcDate(day);
  const todayDate = parseUtcDate(today);
  const diffDays = Math.round((dayDate.getTime() - todayDate.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';

  const weekday = WEEKDAYS[dayDate.getUTCDay()];
  const date = dayDate.getUTCDate();
  const month = MONTHS[dayDate.getUTCMonth()];
  return `${weekday} ${date} ${month}`;
}

export function timeText(iso: string): string {
  const when = new Date(iso);
  const hours = when.getHours();
  const minutes = String(when.getMinutes()).padStart(2, '0');
  const half = hours < 12 ? 'am' : 'pm';
  const clock = `${hours % 12 === 0 ? 12 : hours % 12}:${minutes} ${half}`;
  return `${clock} on ${when.getDate()} ${MONTHS[when.getMonth()]}`;
}
