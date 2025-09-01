import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { MapPin, Navigation, Crosshair, RotateCw } from "lucide-react";
import type { Project } from "@shared/schema";
import { useLocation } from "@/hooks/use-location";
import { calculateDistance, convertUnits, calculateSideLengths } from "@/lib/geodesic";

interface MapPanelProps {
  project: Project | null;
  mode: "rectangle" | "polygon";
  units: "meters" | "feet";
  onProjectUpdate: (updates: Partial<Project>) => void;
}

export default function MapPanel({
  project,
  mode,
  units,
  onProjectUpdate,
}: MapPanelProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const { location, requestLocation, error: locationError, loading: locationLoading } = useLocation();
  const [isDrawing, setIsDrawing] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState<Array<{lat: number, lon: number}>>([]);
  const [mapCenter, setMapCenter] = useState({
    lat: project?.mapCenter.lat || 37.7749,
    lon: project?.mapCenter.lon || -122.4194,
    zoom: project?.mapCenter.zoom || 18,
  });

  // Form state for rectangle mode
  const [rectangleForm, setRectangleForm] = useState({
    length: 12.5,
    breadth: 8.0,
    floors: 2,
    floorHeight: 3.0,
    parapetHeight: 0.9,
    parapetThickness: 0.2,
  });

  // Update form when project changes
  useEffect(() => {
    if (project?.roofData) {
      setRectangleForm({
        length: project.roofData.length || 12.5,
        breadth: project.roofData.breadth || 8.0,
        floors: project.roofData.floors || 2,
        floorHeight: project.roofData.floorHeight || 3.0,
        parapetHeight: project.roofData.parapetHeight || 0.9,
        parapetThickness: project.roofData.parapetThickness || 0.2,
      });
    }
  }, [project]);

  // Update map center when location changes
  useEffect(() => {
    if (location && project) {
      const newCenter = {
        lat: location.latitude,
        lon: location.longitude,
        zoom: 18,
      };
      setMapCenter(newCenter);
      onProjectUpdate({
        mapCenter: newCenter,
      });
    }
  }, [location, project, onProjectUpdate]);

  // Update polygon points when project changes
  useEffect(() => {
    if (project?.roofData.baseCoords) {
      setPolygonPoints(project.roofData.baseCoords);
    }
  }, [project?.roofData.baseCoords]);

  const convertValue = (value: number, fromMeters = true) => {
    if (units === "feet") {
      return fromMeters ? convertUnits(value, "meters", "feet") : value;
    }
    return fromMeters ? value : convertUnits(value, "feet", "meters");
  };

  const getDisplayValue = (value: number) => {
    return convertValue(value, true);
  };

  const handleRectangleFormChange = (field: string, value: number) => {
    const updatedForm = {
      ...rectangleForm,
      [field]: units === "feet" ? convertUnits(value, "feet", "meters") : value,
    };
    setRectangleForm(updatedForm);

    if (project) {
      onProjectUpdate({
        roofData: {
          ...project.roofData,
          ...updatedForm,
        },
      });
    }
  };

  const handleGenerate3D = () => {
    if (!project) return;

    const roofData = {
      ...project.roofData,
      ...rectangleForm,
    };

    onProjectUpdate({
      roofData,
    });
  };

  const handleMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== "polygon" || !isDrawing) return;

    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Convert pixel coordinates to lat/lon using proper map projection
    const pixelToDegreeLat = 0.00001; // Approximate conversion
    const pixelToDegreeLon = 0.00001 / Math.cos(mapCenter.lat * Math.PI / 180);
    
    const newLat = mapCenter.lat + (y - rect.height / 2) * pixelToDegreeLat;
    const newLon = mapCenter.lon + (x - rect.width / 2) * pixelToDegreeLon;

    const newPoint = { lat: newLat, lon: newLon };
    const updatedPoints = [...polygonPoints, newPoint];
    setPolygonPoints(updatedPoints);

    // Calculate side lengths using proper geodesic calculations
    const sideLengths = calculateSideLengths(updatedPoints);

    if (project) {
      onProjectUpdate({
        roofData: {
          ...project.roofData,
          baseCoords: updatedPoints,
          sideLengths,
        },
      });
    }
  };

  const centerOnGPS = () => {
    requestLocation();
  };

  const clearPolygon = () => {
    setPolygonPoints([]);
    setIsDrawing(false);
    if (project) {
      onProjectUpdate({
        roofData: {
          ...project.roofData,
          baseCoords: [],
          sideLengths: [],
        },
      });
    }
  };

  // Create satellite tile background
  const getTileStyle = () => {
    const tileSize = 512;
    const scale = Math.pow(2, mapCenter.zoom);
    const tileX = Math.floor(((mapCenter.lon + 180) / 360) * scale);
    const tileY = Math.floor(((1 - Math.log(Math.tan(mapCenter.lat * Math.PI / 180) + 1 / Math.cos(mapCenter.lat * Math.PI / 180)) / Math.PI) / 2) * scale);
    
    return {
      backgroundImage: `url(https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${mapCenter.zoom}/${tileY}/${tileX})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  };

  return (
    <div className="w-1/2 relative bg-card border-r border-border">
      {/* Map Controls */}
      <Card className="absolute top-4 left-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">Map Controls</div>
          <div className="flex flex-col space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={centerOnGPS}
              disabled={locationLoading}
              className="justify-start"
              data-testid="button-center-gps"
            >
              <MapPin className="mr-2 h-4 w-4" />
              {locationLoading ? "Getting GPS..." : "Center on GPS"}
            </Button>
            {locationError && (
              <div className="text-xs text-red-500 mt-1">{locationError}</div>
            )}
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-muted-foreground">Zoom:</span>
              <span className="font-mono text-foreground">
                {mapCenter.zoom.toFixed(1)}x
              </span>
              <span className="text-xs text-accent">Satellite</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* GPS Status */}
      <Card className="absolute top-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="flex items-center space-x-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${location ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-muted-foreground">
              {location ? 'GPS Active' : 'GPS Inactive'}
            </span>
          </div>
          {location && (
            <div className="text-xs text-muted-foreground mt-1">
              Accuracy: ±{location.accuracy.toFixed(0)}m
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rectangle Input Panel */}
      {mode === "rectangle" && (
        <Card className="absolute bottom-4 left-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg min-w-[280px]">
          <CardContent className="p-4">
            <div className="text-sm font-semibold text-foreground mb-3 flex items-center">
              <div className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></div>
              Rectangle Mode
            </div>
            
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Length</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={getDisplayValue(rectangleForm.length).toFixed(1)}
                      onChange={(e) => handleRectangleFormChange("length", parseFloat(e.target.value) || 0)}
                      className="pr-8 font-mono text-sm"
                      step="0.1"
                      data-testid="input-rectangle-length"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">
                      {units === "meters" ? "m" : "ft"}
                    </span>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Width</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={getDisplayValue(rectangleForm.breadth).toFixed(1)}
                      onChange={(e) => handleRectangleFormChange("breadth", parseFloat(e.target.value) || 0)}
                      className="pr-8 font-mono text-sm"
                      step="0.1"
                      data-testid="input-rectangle-width"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">
                      {units === "meters" ? "m" : "ft"}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Floors</Label>
                  <Input
                    type="number"
                    value={rectangleForm.floors}
                    onChange={(e) => handleRectangleFormChange("floors", parseInt(e.target.value) || 1)}
                    className="font-mono text-sm"
                    min="1"
                    data-testid="input-rectangle-floors"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Floor Height</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={getDisplayValue(rectangleForm.floorHeight).toFixed(1)}
                      onChange={(e) => handleRectangleFormChange("floorHeight", parseFloat(e.target.value) || 0)}
                      className="pr-8 font-mono text-sm"
                      step="0.1"
                      data-testid="input-floor-height"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">
                      {units === "meters" ? "m" : "ft"}
                    </span>
                  </div>
                </div>
              </div>

              <Separator className="my-3" />
              
              <div className="text-xs text-muted-foreground mb-2">Parapet Settings</div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Height</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={getDisplayValue(rectangleForm.parapetHeight).toFixed(1)}
                      onChange={(e) => handleRectangleFormChange("parapetHeight", parseFloat(e.target.value) || 0)}
                      className="pr-8 font-mono text-sm"
                      step="0.1"
                      data-testid="input-parapet-height"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">
                      {units === "meters" ? "m" : "ft"}
                    </span>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Thickness</Label>
                  <div className="relative">
                    <Input
                      type="number"
                      value={getDisplayValue(rectangleForm.parapetThickness).toFixed(2)}
                      onChange={(e) => handleRectangleFormChange("parapetThickness", parseFloat(e.target.value) || 0)}
                      className="pr-8 font-mono text-sm"
                      step="0.05"
                      data-testid="input-parapet-thickness"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">
                      {units === "meters" ? "m" : "ft"}
                    </span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleGenerate3D}
                className="w-full mt-4"
                data-testid="button-generate-3d"
              >
                <Navigation className="mr-2 h-4 w-4" />
                Generate 3D Model
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Polygon Mode Panel */}
      {mode === "polygon" && (
        <Card className="absolute bottom-4 left-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
          <CardContent className="p-4">
            <div className="text-sm font-semibold text-foreground mb-3 flex items-center">
              <div className="w-2 h-2 bg-primary rounded-full mr-2 animate-pulse"></div>
              Polygon Mode
            </div>
            
            <div className="space-y-3">
              <Button
                onClick={() => {
                  setIsDrawing(!isDrawing);
                  if (!isDrawing) {
                    setPolygonPoints([]);
                  }
                }}
                variant={isDrawing ? "destructive" : "default"}
                className="w-full"
                data-testid="button-toggle-drawing"
              >
                <Crosshair className="mr-2 h-4 w-4" />
                {isDrawing ? "Finish Drawing" : "Start Drawing"}
              </Button>
              
              {polygonPoints.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="text-muted-foreground">Points: {polygonPoints.length}</div>
                  {project?.roofData.sideLengths?.map((length, index) => (
                    <div key={index} className="font-mono">
                      Side {index + 1}: {getDisplayValue(length).toFixed(2)} {units === "meters" ? "m" : "ft"}
                    </div>
                  ))}
                  {polygonPoints.length >= 3 && (
                    <div className="text-muted-foreground">
                      Area: {(polygonPoints.reduce((sum, point, i) => {
                        const j = (i + 1) % polygonPoints.length;
                        return sum + (point.lat * polygonPoints[j].lon - polygonPoints[j].lat * point.lon);
                      }, 0) * 0.5 * 111319.9 * 111319.9).toFixed(1)} m²
                    </div>
                  )}
                </div>
              )}
              
              <Button
                onClick={clearPolygon}
                variant="outline"
                className="w-full"
                data-testid="button-clear-polygon"
              >
                <RotateCw className="mr-2 h-4 w-4" />
                Clear Polygon
              </Button>
              
              {polygonPoints.length >= 3 && (
                <Button
                  onClick={handleGenerate3D}
                  className="w-full"
                  data-testid="button-generate-polygon-3d"
                >
                  <Navigation className="mr-2 h-4 w-4" />
                  Generate 3D Model
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Map Scale */}
      <Card className="absolute bottom-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-xs text-muted-foreground mb-1">Scale (Zoom {mapCenter.zoom})</div>
          <div className="flex items-center space-x-2">
            <div className="w-12 h-px bg-foreground"></div>
            <span className="text-xs font-mono text-foreground">
              {units === "meters" ? "5m" : "16ft"}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Coordinates Display */}
      <Card className="absolute bottom-20 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-xs text-muted-foreground">Coordinates</div>
          <div className="text-xs font-mono text-foreground">
            {mapCenter.lat.toFixed(4)}, {mapCenter.lon.toFixed(4)}
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Satellite Map Area */}
      <div
        ref={mapRef}
        onClick={handleMapClick}
        className="w-full h-full relative overflow-hidden cursor-crosshair"
        style={{
          ...getTileStyle(),
          backgroundBlendMode: 'multiply',
        }}
        data-testid="satellite-map"
      >
        {/* Grid overlay for precision */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)
            `,
            backgroundSize: '25px 25px'
          }}
        />

        {/* Rectangle Preview */}
        {mode === "rectangle" && project && (
          <div 
            className="absolute border-2 border-primary bg-primary/20 cursor-move"
            style={{
              top: "47%",
              left: "42%",
              width: `${Math.max(30, (rectangleForm.length / 20) * 120)}px`,
              height: `${Math.max(20, (rectangleForm.breadth / 20) * 120)}px`,
              transform: `rotate(${project.roofData.rotation || 0}deg)`,
            }}
            data-testid="rectangle-preview"
          >
            {/* Measurement Labels */}
            <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-black/90 text-white px-2 py-1 rounded text-xs font-mono">
              {getDisplayValue(rectangleForm.length).toFixed(1)}{units === "meters" ? "m" : "ft"}
            </div>
            <div className="absolute top-1/2 -right-12 transform -translate-y-1/2 rotate-90 bg-black/90 text-white px-2 py-1 rounded text-xs font-mono">
              {getDisplayValue(rectangleForm.breadth).toFixed(1)}{units === "meters" ? "m" : "ft"}
            </div>
          </div>
        )}

        {/* Polygon Points and Lines */}
        {mode === "polygon" && polygonPoints.map((point, index) => {
          // Convert lat/lon to pixel position
          const rect = mapRef.current?.getBoundingClientRect();
          if (!rect) return null;
          
          const pixelToDegreeLat = 0.00001;
          const pixelToDegreeLon = 0.00001 / Math.cos(mapCenter.lat * Math.PI / 180);
          
          const x = ((point.lon - mapCenter.lon) / pixelToDegreeLon) + rect.width / 2;
          const y = ((mapCenter.lat - point.lat) / pixelToDegreeLat) + rect.height / 2;
          
          return (
            <div key={index}>
              {/* Point */}
              <div
                className="absolute w-3 h-3 bg-primary border-2 border-white rounded-full transform -translate-x-1/2 -translate-y-1/2 z-10"
                style={{
                  left: `${Math.max(0, Math.min(100, (x / rect.width) * 100))}%`,
                  top: `${Math.max(0, Math.min(100, (y / rect.height) * 100))}%`,
                }}
                data-testid={`polygon-point-${index}`}
              />
              
              {/* Line to next point */}
              {index < polygonPoints.length - 1 && (
                <div
                  className="absolute h-0.5 bg-primary z-5"
                  style={{
                    left: `${Math.max(0, Math.min(100, (x / rect.width) * 100))}%`,
                    top: `${Math.max(0, Math.min(100, (y / rect.height) * 100))}%`,
                    transformOrigin: 'left center',
                    // Calculate line length and angle to next point
                  }}
                />
              )}
              
              {/* Side length label */}
              {index > 0 && project?.roofData.sideLengths?.[index - 1] && (
                <div
                  className="absolute bg-black/80 text-white px-1 py-0.5 rounded text-xs font-mono transform -translate-x-1/2"
                  style={{
                    left: `${Math.max(0, Math.min(100, (x / rect.width) * 100))}%`,
                    top: `${Math.max(0, Math.min(100, (y / rect.height) * 100)) - 5}%`,
                  }}
                >
                  {getDisplayValue(project.roofData.sideLengths[index - 1]).toFixed(1)}{units === "meters" ? "m" : "ft"}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}