import { useEffect, useRef, useState, type TouchEvent } from 'react';
import Banner from './components/Banner';
import CityPicker from './components/CityPicker';
import DayRow from './components/DayRow';
import { CITIES, type City } from './logic/cities';
import { timeText } from './logic/forecast';
import { browserStorage, loadForecast, type ForecastResult } from './logic/network';

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function bannerText(
  result: Extract<ForecastResult, { source: 'saved' | 'csv' }>,
  city: City,
): string {
  const why =
    result.problem === 'offline'
      ? 'You are offline.'
      : 'The weather service is not answering properly.';
  if (result.source === 'csv') {
    return `${why} Showing the bundled Open-Meteo CSV forecast for ${city.name} (${city.latitude.toFixed(2)}°N, ${city.longitude.toFixed(2)}°E). Pull down or click Refresh to try again.`;
  }
  return `${why} This is the forecast saved at ${timeText(result.savedAt)}. Pull down or click Refresh to try again.`;
}

function noneText(result: Extract<ForecastResult, { source: 'none' }>, city: City): string {
  if (result.problem === 'offline') {
    return (
      `No internet connection, and no saved forecast for ${city.name} yet. Connect to the internet, then ` +
      'try again.'
    );
  }
  return (
    `The weather service is not answering properly, and there is no saved forecast for ${city.name} yet. ` +
    'Try again in a few minutes.'
  );
}

function Credit() {
  return (
    <div className="py-3.5 text-center">
      <a
        href="https://open-meteo.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-[13px] text-[#516173] underline hover:text-[#0f2f4f]"
      >
        Weather data by Open-Meteo.com
      </a>
    </div>
  );
}

export default function App() {
  const [cityId, setCityId] = useState<string>('mumbai');
  const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  const today = todayKey();

  const [result, setResult] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [pullDistance, setPullDistance] = useState<number>(0);

  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    setLoading(true);

    loadForecast(city, { fetchFn: fetch, storage: browserStorage }).then((answer) => {
      if (!live) return;
      setResult(answer);
      setLoading(false);
    });

    return () => {
      live = false;
    };
  }, [city]);

  async function refresh() {
    if (refreshing || loading) return;
    setRefreshing(true);
    const answer = await loadForecast(city, { fetchFn: fetch, storage: browserStorage });
    setResult(answer);
    setRefreshing(false);
  }

  function handleTouchStart(e: TouchEvent<HTMLElement>) {
    if (window.scrollY === 0 && !loading && !refreshing) {
      touchStartY.current = e.touches[0]?.clientY ?? null;
    } else {
      touchStartY.current = null;
    }
  }

  function handleTouchMove(e: TouchEvent<HTMLElement>) {
    if (touchStartY.current === null) return;
    const currentY = e.touches[0]?.clientY ?? touchStartY.current;
    const delta = currentY - touchStartY.current;
    if (delta > 0 && window.scrollY === 0) {
      setPullDistance(Math.min(delta * 0.5, 64));
    } else {
      setPullDistance(0);
    }
  }

  function handleTouchEnd(e: TouchEvent<HTMLElement>) {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    const delta = endY - touchStartY.current;
    touchStartY.current = null;
    setPullDistance(0);
    if (delta > 72 && window.scrollY === 0) {
      void refresh();
    }
  }

  return (
    <div
      className="mx-auto flex min-h-screen w-full max-w-xl flex-col bg-[#eef3f8]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <header className="flex items-center justify-between px-4 pt-3 pb-2">
        <h1 className="text-[28px] font-extrabold tracking-tight text-[#0f2f4f]">Rain Check</h1>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading || refreshing}
          aria-label="Refresh forecast"
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[#c9d3e0] bg-white px-3.5 text-[14px] font-medium text-[#0f2f4f] transition-opacity hover:border-[#0f4c81] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
          >
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
            <path d="M16 16h5v5" />
          </svg>
          <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
      </header>

      <CityPicker value={cityId} onChange={setCityId} />

      {pullDistance > 10 && !refreshing && (
        <div
          className="flex items-center justify-center text-[13px] text-[#516173] transition-all"
          style={{ height: `${pullDistance}px` }}
        >
          {pullDistance > 36 ? 'Release to refresh' : 'Pull down to refresh'}
        </div>
      )}

      <main className="flex flex-1 flex-col gap-2 p-4">
        {refreshing && (
          <div className="flex items-center justify-center gap-2 py-1 text-[13px] text-[#516173]">
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-[#c9d3e0] border-t-[#0f4c81]"
            />
            <span>Updating forecast for {city.name}...</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 py-16">
            <div
              role="status"
              aria-label={`Getting the forecast for ${city.name}`}
              className="h-9 w-9 animate-spin rounded-full border-4 border-[#c9d3e0] border-t-[#0f4c81]"
            />
            <p className="text-[16px] text-[#516173]">Getting the forecast for {city.name}</p>
          </div>
        ) : result?.source === 'none' ? (
          <div className="flex flex-col gap-3.5 rounded-2xl bg-white p-[18px]">
            <p className="text-[16px] leading-[23px] text-[#1f2d3d]">{noneText(result, city)}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="min-h-[46px] self-start cursor-pointer rounded-xl bg-[#0f4c81] px-5 text-[16px] font-bold text-white transition-opacity active:opacity-70"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {(result?.source === 'saved' || result?.source === 'csv') && (
              <Banner text={bannerText(result, city)} />
            )}
            <div className="flex flex-col gap-2">
              {result?.days.map((item) => (
                <DayRow key={item.day} item={item} today={today} />
              ))}
            </div>
          </>
        )}

        <div className="mt-auto">
          <Credit />
        </div>
      </main>
    </div>
  );
}
