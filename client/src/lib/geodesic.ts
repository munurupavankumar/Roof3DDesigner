/**
 * Geodesic distance calculations and unit conversions
 * Uses the Haversine formula for accurate distance measurements
 */

export interface Coordinate {
  lat: number;
  lon: number;
}

/**
 * Calculate geodesic distance between two coordinates using Haversine formula
 * @param coord1 First coordinate
 * @param coord2 Second coordinate
 * @returns Distance in meters
 */
export function calculateDistance(coord1: Coordinate, coord2: Coordinate): number {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (coord1.lat * Math.PI) / 180;
  const φ2 = (coord2.lat * Math.PI) / 180;
  const Δφ = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const Δλ = ((coord2.lon - coord1.lon) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Calculate the bearing between two coordinates
 * @param coord1 First coordinate
 * @param coord2 Second coordinate
 * @returns Bearing in degrees
 */
export function calculateBearing(coord1: Coordinate, coord2: Coordinate): number {
  const φ1 = (coord1.lat * Math.PI) / 180;
  const φ2 = (coord2.lat * Math.PI) / 180;
  const Δλ = ((coord2.lon - coord1.lon) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  const θ = Math.atan2(y, x);
  return ((θ * 180) / Math.PI + 360) % 360;
}

/**
 * Convert between different units of measurement
 * @param value Value to convert
 * @param fromUnit Source unit
 * @param toUnit Target unit
 * @returns Converted value
 */
export function convertUnits(
  value: number,
  fromUnit: "meters" | "feet",
  toUnit: "meters" | "feet"
): number {
  if (fromUnit === toUnit) return value;

  if (fromUnit === "meters" && toUnit === "feet") {
    return value * 3.28084;
  }
  
  if (fromUnit === "feet" && toUnit === "meters") {
    return value / 3.28084;
  }

  return value;
}

/**
 * Calculate the area of a polygon given its coordinates
 * @param coordinates Array of coordinates forming the polygon
 * @returns Area in square meters
 */
export function calculatePolygonArea(coordinates: Coordinate[]): number {
  if (coordinates.length < 3) return 0;

  let area = 0;
  const n = coordinates.length;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const lat1 = coordinates[i].lat * Math.PI / 180;
    const lat2 = coordinates[j].lat * Math.PI / 180;
    const lon1 = coordinates[i].lon * Math.PI / 180;
    const lon2 = coordinates[j].lon * Math.PI / 180;

    area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  area = Math.abs(area * 6371000 * 6371000 / 2); // Earth radius squared
  return area;
}

/**
 * Generate side lengths for a polygon
 * @param coordinates Array of coordinates
 * @returns Array of side lengths in meters
 */
export function calculateSideLengths(coordinates: Coordinate[]): number[] {
  if (coordinates.length < 2) return [];

  const sideLengths: number[] = [];
  
  for (let i = 0; i < coordinates.length; i++) {
    const nextIndex = (i + 1) % coordinates.length;
    const distance = calculateDistance(coordinates[i], coordinates[nextIndex]);
    sideLengths.push(distance);
  }

  return sideLengths;
}

/**
 * Validate coordinate within reasonable bounds
 * @param coord Coordinate to validate
 * @returns True if valid
 */
export function isValidCoordinate(coord: Coordinate): boolean {
  return (
    coord.lat >= -90 &&
    coord.lat <= 90 &&
    coord.lon >= -180 &&
    coord.lon <= 180
  );
}

/**
 * Calculate precision accuracy for a given zoom level
 * @param zoomLevel Map zoom level
 * @returns Estimated accuracy in meters
 */
export function calculateAccuracy(zoomLevel: number): number {
  // Higher zoom = better accuracy
  const baseAccuracy = 156543.03392; // meters per pixel at zoom 0
  return baseAccuracy / Math.pow(2, zoomLevel);
}
