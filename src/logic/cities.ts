export interface City {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  csvFallback?: string;
}

export const CITIES: City[] = [
  { id: 'mumbai', name: 'Mumbai', latitude: 19.08, longitude: 72.88 },
  { id: 'delhi', name: 'Delhi', latitude: 28.61, longitude: 77.21 },
  { id: 'bengaluru', name: 'Bengaluru', latitude: 12.97, longitude: 77.59 },
  { id: 'chennai', name: 'Chennai', latitude: 13.08, longitude: 80.27 },
  { id: 'kolkata', name: 'Kolkata', latitude: 22.57, longitude: 88.36 },
  { id: 'hyderabad', name: 'Hyderabad', latitude: 17.39, longitude: 78.49 },
  { id: 'kochi', name: 'Kochi', latitude: 9.93, longitude: 76.27 },
  { id: 'guwahati', name: 'Guwahati', latitude: 26.14, longitude: 91.74 },
  {
    id: 'berlin',
    name: 'Berlin',
    latitude: 52.512604,
    longitude: 13.419517,
    csvFallback: '/assets/aistudio/open-meteo-52.51N13.42E38m_50d3aa51.csv',
  },
];
