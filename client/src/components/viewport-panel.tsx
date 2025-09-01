import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Home, 
  ArrowUp, 
  Eye, 
  Square, 
  Circle, 
  Download,
  Sun
} from "lucide-react";
import type { Project } from "@shared/schema";
import { convertUnits } from "@/lib/geodesic";

interface ViewportPanelProps {
  project: Project | null;
  units: "meters" | "feet";
  onProjectUpdate: (updates: Partial<Project>) => void;
}

export default function ViewportPanel({
  project,
  units,
  onProjectUpdate,
}: ViewportPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedObstacle, setSelectedObstacle] = useState<string | null>(null);
  const [cameraView, setCameraView] = useState("perspective");

  // Mock 3D rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !project) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = "#263238";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, canvas.height);
      ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 20) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }

    // Draw building outline (mock 3D perspective)
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const roofData = project.roofData;
    
    if (roofData && project.roofType === "rectangle") {
      const width = (roofData.length || 12.5) * 8; // Scale for display
      const height = (roofData.breadth || 8.0) * 8;
      const buildingHeight = (roofData.floors || 2) * (roofData.floorHeight || 3.0) * 3;

      // Draw roof surface
      ctx.fillStyle = "rgba(96, 125, 139, 0.3)";
      ctx.strokeStyle = "#607D8B";
      ctx.lineWidth = 2;
      ctx.fillRect(centerX - width/2, centerY - height/2, width, height);
      ctx.strokeRect(centerX - width/2, centerY - height/2, width, height);

      // Draw parapet walls
      ctx.fillStyle = "rgba(84, 110, 122, 0.6)";
      ctx.strokeStyle = "#546E7A";
      ctx.lineWidth = 1;
      
      const parapetHeight = (roofData.parapetHeight || 0.9) * 10;
      
      // Front parapet
      ctx.fillRect(centerX - width/2, centerY + height/2, width, parapetHeight);
      ctx.strokeRect(centerX - width/2, centerY + height/2, width, parapetHeight);
      
      // Right parapet (3D effect)
      ctx.fillRect(centerX + width/2, centerY - height/2, parapetHeight/2, height);
      ctx.strokeRect(centerX + width/2, centerY - height/2, parapetHeight/2, height);

      // Draw obstacles
      project.obstacles?.forEach((obstacle, index) => {
        const obstacleX = centerX - width/2 + (obstacle.position?.x || 0.3) * width;
        const obstacleY = centerY - height/2 + (obstacle.position?.y || 0.2) * height;
        const obstacleWidth = (obstacle.dimensions?.width || 1.5) * 15;
        const obstacleHeight = (obstacle.dimensions?.height || 1.0) * 15;

        if (obstacle.type === "rectangle") {
          ctx.fillStyle = obstacle.name.includes("AC") ? "rgba(255, 152, 0, 0.4)" : "rgba(33, 150, 243, 0.4)";
          ctx.strokeStyle = obstacle.name.includes("AC") ? "#FF9800" : "#2196F3";
        } else {
          ctx.fillStyle = "rgba(76, 175, 80, 0.4)";
          ctx.strokeStyle = "#4CAF50";
        }

        ctx.lineWidth = 2;
        if (obstacle.type === "circle") {
          ctx.beginPath();
          ctx.arc(obstacleX, obstacleY, obstacleWidth/2, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(obstacleX, obstacleY, obstacleWidth, obstacleHeight);
          ctx.strokeRect(obstacleX, obstacleY, obstacleWidth, obstacleHeight);
        }
      });

      // Draw measurements
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      
      // Length measurement
      const lengthText = `${convertUnits(roofData.length || 12.5, "meters", units).toFixed(1)}${units === "meters" ? "m" : "ft"}`;
      ctx.fillRect(centerX - 25, centerY - height/2 - 30, 50, 16);
      ctx.fillStyle = "white";
      ctx.fillText(lengthText, centerX, centerY - height/2 - 20);
      
      // Width measurement
      ctx.save();
      ctx.translate(centerX + width/2 + 30, centerY);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.fillRect(-25, -8, 50, 16);
      ctx.fillStyle = "white";
      const widthText = `${convertUnits(roofData.breadth || 8.0, "meters", units).toFixed(1)}${units === "meters" ? "m" : "ft"}`;
      ctx.fillText(widthText, 0, 4);
      ctx.restore();
    }

    // Add camera info
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Camera: ${cameraView} • Distance: 15m`, centerX, canvas.height - 20);

  }, [project, units, cameraView]);

  const convertValue = (value: number) => {
    return convertUnits(value, "meters", units);
  };

  const addObstacle = (type: "rectangle" | "circle") => {
    if (!project) return;

    const newObstacle = {
      id: `obstacle-${Date.now()}`,
      type,
      name: type === "rectangle" ? "AC Unit" : type === "circle" ? "Vent" : "Skylight",
      position: { x: 0.3, y: 0.2 },
      dimensions: type === "rectangle" 
        ? { width: 1.5, height: 1.0 }
        : { radius: 0.75 },
      height: 0.5,
    };

    onProjectUpdate({
      obstacles: [...(project.obstacles || []), newObstacle],
    });
  };

  const handleExport = (format: "gltf" | "obj" | "json") => {
    // Mock export functionality
    console.log(`Exporting as ${format}`);
  };

  if (!project) {
    return (
      <div className="w-1/2 flex items-center justify-center bg-gradient-to-br from-slate-700 to-slate-800">
        <div className="text-center text-white/60">
          <div className="text-lg mb-2">No Project</div>
          <div className="text-sm">Create or load a project to view 3D model</div>
        </div>
      </div>
    );
  }

  const totalArea = project.roofType === "rectangle" 
    ? (project.roofData.length || 0) * (project.roofData.breadth || 0)
    : 100; // Mock for polygon

  const totalHeight = (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0) + (project.roofData.parapetHeight || 0.9);

  return (
    <div className="w-1/2 relative bg-gradient-to-br from-slate-700 to-slate-800">
      {/* 3D Viewport Controls */}
      <Card className="absolute top-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">3D Controls</div>
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCameraView("home")}
              className="p-2"
              title="Reset View"
              data-testid="button-reset-view"
            >
              <Home className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCameraView("top")}
              className="p-2"
              title="Top View"
              data-testid="button-top-view"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCameraView("front")}
              className="p-2"
              title="Front View"
              data-testid="button-front-view"
            >
              <Eye className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Obstacles Panel */}
      <Card className="absolute top-4 left-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">Add Obstacles</div>
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => addObstacle("rectangle")}
              className="w-full justify-start"
              data-testid="button-add-ac-unit"
            >
              <Square className="mr-2 h-4 w-4 text-accent" />
              AC Unit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => addObstacle("rectangle")}
              className="w-full justify-start"
              data-testid="button-add-skylight"
            >
              <Square className="mr-2 h-4 w-4 text-blue-500" />
              Skylight
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => addObstacle("circle")}
              className="w-full justify-start"
              data-testid="button-add-vent"
            >
              <Circle className="mr-2 h-4 w-4 text-green-500" />
              Vent
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Model Info Panel */}
      <Card className="absolute bottom-4 left-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">Model Info</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Area:</span>
              <span className="font-mono text-foreground" data-testid="text-model-area">
                {convertValue(totalArea).toFixed(1)} {units === "meters" ? "m²" : "ft²"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Height:</span>
              <span className="font-mono text-foreground" data-testid="text-model-height">
                {convertValue(totalHeight).toFixed(1)} {units === "meters" ? "m" : "ft"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vertices:</span>
              <span className="font-mono text-foreground">
                {project.roofType === "rectangle" ? "24" : (project.roofData.baseCoords?.length || 0) * 2}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Obstacles:</span>
              <span className="font-mono text-foreground" data-testid="text-obstacles-count">
                {project.obstacles?.length || 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export Options Panel */}
      <Card className="absolute bottom-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">Export Options</div>
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport("gltf")}
              className="w-full justify-between"
              data-testid="button-export-gltf"
            >
              <span>GLTF</span>
              <Download className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport("obj")}
              className="w-full justify-between"
              data-testid="button-export-obj"
            >
              <span>OBJ</span>
              <Download className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleExport("json")}
              className="w-full justify-between"
              data-testid="button-export-json"
            >
              <span>JSON</span>
              <Download className="h-3 w-3" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 3D Viewport Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full h-full"
        style={{ width: "100%", height: "100%" }}
        data-testid="3d-viewport"
      />

      {/* Lighting Indicator */}
      <div className="absolute top-8 right-8 text-white/40 text-xs flex items-center">
        <Sun className="mr-1 h-3 w-3" />
        Daylight Simulation
      </div>
    </div>
  );
}
