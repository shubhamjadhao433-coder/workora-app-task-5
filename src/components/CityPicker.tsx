import { CITIES } from '../logic/cities';

interface CityPickerProps {
  value: string;
  onChange: (cityId: string) => void;
}

export default function CityPicker({ value, onChange }: CityPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Select a city"
      className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto px-4 py-1"
    >
      {CITIES.map((city) => {
        const chosen = city.id === value;
        return (
          <button
            key={city.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            onClick={() => onChange(city.id)}
            className={`min-h-[40px] shrink-0 cursor-pointer rounded-[20px] border px-3.5 text-[15px] transition-opacity active:opacity-70 ${
              chosen
                ? 'border-[#0f4c81] bg-[#0f4c81] font-bold text-white'
                : 'border-[#c9d3e0] bg-white font-normal text-[#1f2d3d] hover:border-[#0f4c81]/50'
            }`}
          >
            {city.name}
          </button>
        );
      })}
    </div>
  );
}
