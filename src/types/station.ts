export interface Station {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  price: number;
  fuelType: string;
}

export interface StationWithDistance extends Station {
  distance: number;
}

export interface GeoPosition {
  latitude: number;
  longitude: number;
}

export interface GeoError {
  code: number;
  message: string;
}

export type SortOrder = 'asc' | 'desc' | null;
