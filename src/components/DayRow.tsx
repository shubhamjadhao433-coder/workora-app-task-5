import { useState } from 'react';
import { dayLabel, type ForecastDay } from '../logic/forecast';
import { describeWeather, type WeatherKind } from '../logic/weather';

const DEGREE = '\u00B0';

const COLOURS: Record<WeatherKind, string> = {
  sun: '#e89a0c',
  cloud: '#8592a6',
  fog: '#a5afbe',
  rain: '#2f6fd6',
  snow: '#79b4e6',
  storm: '#5b3fb5',
};

interface DayRowProps {
  item: ForecastDay;
  today: string;
}

export default function DayRow({ item, today }: DayRowProps) {
  const [expanded, setExpanded] = useState(false);
  const weather = describeWeather(item.code);
  const when = dayLabel(item.day, today);
  const rain = item.rain === null ? 'Rain: not known' : `Rain ${item.rain}%`;
  const isToday = when === 'Today';
  const hasHourly = Boolean(item.hourly && item.hourly.length > 0);

  return (
    <div
      className={`rounded-[14px] bg-white ${
        isToday ? 'border-2 border-[#0f4c81]' : ''
      }`}
    >
      <button
        type="button"
        disabled={!hasHourly}
        onClick={() => hasHourly && setExpanded((prev) => !prev)}
        aria-expanded={hasHourly ? expanded : undefined}
        aria-label={`${when}: ${weather.text}, ${item.max} to ${item.min} degrees, ${rain}`}
        className={`flex w-full items-center gap-3 px-3.5 py-3 text-left ${
          hasHourly ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 rounded-full"
          style={{ backgroundColor: COLOURS[weather.kind] }}
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[16px] font-bold text-[#1f2d3d]">{when}</div>
          <div className="text-[14px] text-[#516173]">{weather.text}</div>
        </div>
        <div className="shrink-0 space-y-0.5 text-right">
          <div className="text-[16px] font-semibold text-[#1f2d3d]">
            {item.max}
            {DEGREE} / {item.min}
            {DEGREE}
          </div>
          <div className="text-[13px] text-[#2f6fd6]">{rain}</div>
        </div>
      </button>

      {expanded && item.hourly && (
        <div className="border-t border-[#eef3f8] px-3.5 pt-2.5 pb-3">
          <div className="mb-1.5 text-[12px] font-medium text-[#516173]">
            Hourly temperature ({DEGREE}C)
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {item.hourly.map((point) => (
              <div
                key={point.time}
                className="flex shrink-0 flex-col items-center rounded-lg bg-[#eef3f8] px-2.5 py-1.5 text-center"
              >
                <span className="text-[11px] text-[#516173]">{point.time}</span>
                <span className="text-[13px] font-semibold text-[#1f2d3d]">
                  {point.temp}
                  {DEGREE}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
