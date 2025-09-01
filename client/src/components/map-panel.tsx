import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { MapPin, Navigation, Crosshair } from "lucide-react";
import type { Project } from "@shared/schema";
import { useLocation } from "@/hooks/use-location";
import { calculateDistance, convertUnits } from "@/lib/geodesic";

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
  const { location, requestLocation, error: locationError } = useLocation();
  const [isDrawing, setIsDrawing] = useState(false);
  const [polygonPoints, setPolygonPoints] = useState<Array<{lat: number, lon: number}>>([]);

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

    // Convert pixel coordinates to lat/lon (mock conversion)
    const lat = project?.mapCenter.lat || 37.7749;
    const lon = project?.mapCenter.lon || -122.4194;
    
    // Add some variation based on click position
    const newLat = lat + (y - rect.height / 2) * 0.0001;
    const newLon = lon + (x - rect.width / 2) * 0.0001;

    const newPoint = { lat: newLat, lon: newLon };
    const updatedPoints = [...polygonPoints, newPoint];
    setPolygonPoints(updatedPoints);

    // Calculate side lengths
    if (updatedPoints.length > 1) {
      const sideLengths = updatedPoints.map((point, index) => {
        if (index === 0) return 0;
        const prevPoint = updatedPoints[index - 1];
        return calculateDistance(prevPoint, point);
      }).slice(1);

      if (project) {
        onProjectUpdate({
          roofData: {
            ...project.roofData,
            baseCoords: updatedPoints,
            sideLengths,
          },
        });
      }
    }
  };

  const centerOnGPS = () => {
    requestLocation();
  };

  useEffect(() => {
    if (location && project) {
      onProjectUpdate({
        mapCenter: {
          lat: location.latitude,
          lon: location.longitude,
          zoom: 18,
        },
      });
    }
  }, [location, project, onProjectUpdate]);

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
              className="justify-start"
              data-testid="button-center-gps"
            >
              <MapPin className="mr-2 h-4 w-4" />
              Center on GPS
            </Button>
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-muted-foreground">Zoom:</span>
              <span className="font-mono text-foreground">
                {project?.mapCenter.zoom.toFixed(1)}x
              </span>
              <span className="text-xs text-accent">Enhanced</span>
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
                onClick={() => setIsDrawing(!isDrawing)}
                variant={isDrawing ? "destructive" : "default"}
                className="w-full"
                data-testid="button-toggle-drawing"
              >
                <Crosshair className="mr-2 h-4 w-4" />
                {isDrawing ? "Stop Drawing" : "Start Drawing"}
              </Button>
              
              {polygonPoints.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="text-muted-foreground">Points: {polygonPoints.length}</div>
                  {project?.roofData.sideLengths?.map((length, index) => (
                    <div key={index} className="font-mono">
                      Side {index + 1}: {getDisplayValue(length).toFixed(2)} {units === "meters" ? "m" : "ft"}
                    </div>
                  ))}
                </div>
              )}
              
              <Button
                onClick={() => {
                  setPolygonPoints([]);
                  setIsDrawing(false);
                }}
                variant="outline"
                className="w-full"
                data-testid="button-clear-polygon"
              >
                Clear Polygon
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Map Scale */}
      <Card className="absolute bottom-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-xs text-muted-foreground mb-1">Scale</div>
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
            {project?.mapCenter.lat.toFixed(4)}, {project?.mapCenter.lon.toFixed(4)}
          </div>
        </CardContent>
      </Card>

      {/* Satellite Map Area */}
      <div
        ref={mapRef}
        onClick={handleMapClick}
        className="w-full h-full bg-gradient-to-br from-blue-300 to-blue-500 relative overflow-hidden cursor-crosshair"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px'
        }}
        data-testid="satellite-map"
      >
        {/* Simulated satellite imagery */}
        <div className="absolute inset-0 opacity-70">
          <div className="absolute top-[40%] left-[35%] w-20 h-16 bg-gray-400 transform rotate-12 opacity-60"></div>
          <div className="absolute top-[45%] left-[50%] w-16 h-12 bg-gray-500 transform -rotate-6 opacity-60"></div>
          <div className="absolute top-[55%] left-[40%] w-24 h-18 bg-gray-300 transform rotate-3 opacity-60"></div>
        </div>

        {/* Rectangle Preview */}
        {mode === "rectangle" && project && (
          <div 
            className="absolute border-2 border-primary bg-primary/10 cursor-move"
            style={{
              top: "47%",
              left: "42%",
              width: `${(rectangleForm.length / 20) * 100}px`,
              height: `${(rectangleForm.breadth / 20) * 100}px`,
              transform: `rotate(${project.roofData.rotation || 0}deg)`,
            }}
            data-testid="rectangle-preview"
          >
            {/* Measurement Labels */}
            <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-2 py-1 rounded text-xs font-mono">
              {getDisplayValue(rectangleForm.length).toFixed(1)}{units === "meters" ? "m" : "ft"}
            </div>
            <div className="absolute top-1/2 -right-12 transform -translate-y-1/2 rotate-90 bg-black/80 text-white px-2 py-1 rounded text-xs font-mono">
              {getDisplayValue(rectangleForm.breadth).toFixed(1)}{units === "meters" ? "m" : "ft"}
            </div>
          </div>
        )}

        {/* Polygon Points */}
        {mode === "polygon" && polygonPoints.map((point, index) => (
          <div
            key={index}
            className="absolute w-2 h-2 bg-primary border-2 border-white rounded-full transform -translate-x-1/2 -translate-y-1/2 z-10"
            style={{
              left: `${45 + index * 5}%`,
              top: `${50 + (index % 2) * 10}%`,
            }}
            data-testid={`polygon-point-${index}`}
          />
        ))}
      </div>
    </div>
  );
}
