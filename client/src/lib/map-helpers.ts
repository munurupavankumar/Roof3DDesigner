/**
 * Map integration and coordinate transformation utilities
 * Provides functions for working with satellite maps and coordinate systems
 */

export interface MapConfig {
  center: { lat: number; lon: number };
  zoom: number;
  style: "satellite" | "hybrid" | "terrain";
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * Convert screen coordinates to geographic coordinates
 * @param screenX Screen X coordinate
 * @param screenY Screen Y coordinate
 * @param mapCenter Map center coordinates
 * @param zoom Map zoom level
 * @param containerWidth Container width in pixels
 * @param containerHeight Container height in pixels
 * @returns Geographic coordinates
 */
export function screenToGeo(
  screenX: number,
  screenY: number,
  mapCenter: { lat: number; lon: number },
  zoom: number,
  containerWidth: number,
  containerHeight: number
): { lat: number; lon: number } {
  // Convert screen coordinates to tile coordinates
  const tileSize = 256;
  const scale = Math.pow(2, zoom);
  
  // Calculate offset from center
  const offsetX = screenX - containerWidth / 2;
  const offsetY = screenY - containerHeight / 2;
  
  // Convert to degrees
  const degPerPixel = 360 / (tileSize * scale);
  const latDegPerPixel = degPerPixel * Math.cos(mapCenter.lat * Math.PI / 180);
  
  const lat = mapCenter.lat - (offsetY * latDegPerPixel);
  const lon = mapCenter.lon + (offsetX * degPerPixel);
  
  return { lat, lon };
}

/**
 * Convert geographic coordinates to screen coordinates
 * @param lat Latitude
 * @param lon Longitude
 * @param mapCenter Map center coordinates
 * @param zoom Map zoom level
 * @param containerWidth Container width in pixels
 * @param containerHeight Container height in pixels
 * @returns Screen coordinates
 */
export function geoToScreen(
  lat: number,
  lon: number,
  mapCenter: { lat: number; lon: number },
  zoom: number,
  containerWidth: number,
  containerHeight: number
): { x: number; y: number } {
  const tileSize = 256;
  const scale = Math.pow(2, zoom);
  
  // Calculate degrees per pixel
  const degPerPixel = 360 / (tileSize * scale);
  const latDegPerPixel = degPerPixel * Math.cos(mapCenter.lat * Math.PI / 180);
  
  // Calculate offset in pixels
  const offsetX = (lon - mapCenter.lon) / degPerPixel;
  const offsetY = (mapCenter.lat - lat) / latDegPerPixel;
  
  const x = containerWidth / 2 + offsetX;
  const y = containerHeight / 2 + offsetY;
  
  return { x, y };
}

/**
 * Calculate map bounds for a given center and zoom level
 * @param center Map center coordinates
 * @param zoom Map zoom level
 * @param containerWidth Container width in pixels
 * @param containerHeight Container height in pixels
 * @returns Map bounds
 */
export function calculateMapBounds(
  center: { lat: number; lon: number },
  zoom: number,
  containerWidth: number,
  containerHeight: number
): MapBounds {
  const tileSize = 256;
  const scale = Math.pow(2, zoom);
  const degPerPixel = 360 / (tileSize * scale);
  
  const latDegPerPixel = degPerPixel * Math.cos(center.lat * Math.PI / 180);
  
  const latRange = (containerHeight / 2) * latDegPerPixel;
  const lonRange = (containerWidth / 2) * degPerPixel;
  
  return {
    north: center.lat + latRange,
    south: center.lat - latRange,
    east: center.lon + lonRange,
    west: center.lon - lonRange,
  };
}

/**
 * Get optimal zoom level for a given area
 * @param bounds Geographic bounds to fit
 * @param containerWidth Container width in pixels
 * @param containerHeight Container height in pixels
 * @returns Optimal zoom level
 */
export function getOptimalZoom(
  bounds: MapBounds,
  containerWidth: number,
  containerHeight: number
): number {
  const latRange = bounds.north - bounds.south;
  const lonRange = bounds.east - bounds.west;
  
  const tileSize = 256;
  
  // Calculate zoom for latitude and longitude
  const latZoom = Math.log2(360 / latRange * containerHeight / tileSize);
  const lonZoom = Math.log2(360 / lonRange * containerWidth / tileSize);
  
  // Use the smaller zoom to ensure everything fits
  return Math.floor(Math.min(latZoom, lonZoom));
}

/**
 * Generate tile URL for satellite imagery
 * @param x Tile X coordinate
 * @param y Tile Y coordinate
 * @param z Zoom level
 * @param style Map style
 * @returns Tile URL
 */
export function getTileUrl(x: number, y: number, z: number, style: string = "satellite"): string {
  // This would normally use a real tile provider like Mapbox or Google Maps
  // For demo purposes, return a placeholder
  return `https://api.mapbox.com/styles/v1/mapbox/${style}-v9/tiles/${z}/${x}/${y}?access_token={accessToken}`;
}

/**
 * Calculate scale for measurements display
 * @param zoom Map zoom level
 * @param latitude Current latitude
 * @returns Scale in meters per pixel
 */
export function calculateScale(zoom: number, latitude: number): number {
  const earthCircumference = 40075017; // meters
  const tileSize = 256;
  
  const metersPerPixel = (earthCircumference * Math.cos(latitude * Math.PI / 180)) / 
                        (tileSize * Math.pow(2, zoom));
  
  return metersPerPixel;
}

/**
 * Check if coordinates are within valid bounds
 * @param coords Coordinates to validate
 * @returns True if valid
 */
export function isValidCoordinates(coords: { lat: number; lon: number }): boolean {
  return (
    coords.lat >= -85.0511 && coords.lat <= 85.0511 &&
    coords.lon >= -180 && coords.lon <= 180
  );
}

/**
 * Get map style configuration for different providers
 * @param provider Map provider
 * @param style Style name
 * @returns Style configuration
 */
export function getMapStyle(provider: "mapbox" | "google" | "osm", style: string) {
  const styles = {
    mapbox: {
      satellite: "satellite-v9",
      hybrid: "satellite-streets-v12",
      terrain: "outdoors-v12",
    },
    google: {
      satellite: "satellite",
      hybrid: "hybrid",
      terrain: "terrain",
    },
    osm: {
      satellite: "satellite",
      hybrid: "humanitarian",
      terrain: "landscape",
    },
  };

  return styles[provider]?.[style as keyof typeof styles[typeof provider]] || styles[provider].satellite;
}

/**
 * Calculate distance per pixel at current zoom and location
 * @param zoom Map zoom level
 * @param latitude Current latitude
 * @param units Units for result
 * @returns Distance per pixel
 */
export function getDistancePerPixel(
  zoom: number, 
  latitude: number, 
  units: "meters" | "feet" = "meters"
): number {
  const metersPerPixel = calculateScale(zoom, latitude);
  
  if (units === "feet") {
    return metersPerPixel * 3.28084;
  }
  
  return metersPerPixel;
}

/**
 * Snap coordinate to grid
 * @param coord Input coordinate
 * @param gridSize Grid size in degrees
 * @returns Snapped coordinate
 */
export function snapToGrid(
  coord: { lat: number; lon: number }, 
  gridSize: number = 0.00001
): { lat: number; lon: number } {
  return {
    lat: Math.round(coord.lat / gridSize) * gridSize,
    lon: Math.round(coord.lon / gridSize) * gridSize,
  };
}
