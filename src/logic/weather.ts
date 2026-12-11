export type WeatherKind = 'sun' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';

export interface WeatherDescription {
  text: string;
  kind: WeatherKind;
}

const WORDS: Array<[number[], string, WeatherKind]> = [
  [[-1], 'Temperature forecast', 'cloud'],
  [[0], 'Clear sky', 'sun'],
  [[1], 'Mostly clear', 'sun'],
  [[2], 'Partly cloudy', 'cloud'],
  [[3], 'Overcast', 'cloud'],
  [[45, 48], 'Fog', 'fog'],
  [[51, 53, 55, 56, 57], 'Drizzle', 'rain'],
  [[61, 66], 'Light rain', 'rain'],
  [[63], 'Rain', 'rain'],
  [[65, 67], 'Heavy rain', 'rain'],
  [[71, 73, 75, 77, 85, 86], 'Snow', 'snow'],
  [[80, 81], 'Rain showers', 'rain'],
  [[82], 'Heavy showers', 'rain'],
  [[95], 'Thunderstorm', 'storm'],
  [[96, 99], 'Thunderstorm with hail', 'storm'],
];

export function describeWeather(code: number): WeatherDescription {
  const found = WORDS.find(([codes]) => codes.includes(code));
  return found ? { text: found[1], kind: found[2] } : { text: 'Unknown weather', kind: 'cloud' };
}
