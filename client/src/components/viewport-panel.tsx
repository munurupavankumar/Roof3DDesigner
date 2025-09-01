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
  Sun,
  RotateCw,
  Move3d
} from "lucide-react";
import type { Project } from "@shared/schema";
import { convertUnits } from "@/lib/geodesic";
import * as THREE from "three";
import { generateRectangularRoof, generatePolygonalRoof, generateObstacleGeometry, exportToGLTF, exportToOBJ } from "@/lib/three-helpers";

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
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animationIdRef = useRef<number | null>(null);
  const [selectedObstacle, setSelectedObstacle] = useState<string | null>(null);
  const [cameraView, setCameraView] = useState("perspective");
  const [modelRotation, setModelRotation] = useState(0);
  const [sceneInitialized, setSceneInitialized] = useState(false);

  // Initialize Three.js scene
  useEffect(() => {
    if (!mountRef.current || sceneInitialized) return;

    try {
      // Scene setup
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x263238);
      sceneRef.current = scene;

      // Camera setup
      const camera = new THREE.PerspectiveCamera(
        75,
        mountRef.current.clientWidth / mountRef.current.clientHeight,
        0.1,
        1000
      );
      camera.position.set(15, 12, 15);
      camera.lookAt(0, 0, 0);
      cameraRef.current = camera;

      // Renderer setup
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;
      mountRef.current.appendChild(renderer.domElement);

      // Lighting
      const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(10, 10, 5);
      directionalLight.castShadow = true;
      directionalLight.shadow.mapSize.width = 2048;
      directionalLight.shadow.mapSize.height = 2048;
      scene.add(directionalLight);

      // Grid helper
      const gridHelper = new THREE.GridHelper(50, 50, 0x888888, 0x333333);
      scene.add(gridHelper);

      // Ground plane
      const groundGeometry = new THREE.PlaneGeometry(100, 100);
      const groundMaterial = new THREE.MeshLambertMaterial({ color: 0x555555 });
      const ground = new THREE.Mesh(groundGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      setSceneInitialized(true);

      // Animation loop
      const animate = () => {
        animationIdRef.current = requestAnimationFrame(animate);
        
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      };
      animate();

      // Handle window resize
      const handleResize = () => {
        if (mountRef.current && cameraRef.current && rendererRef.current) {
          camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
        }
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        if (animationIdRef.current) {
          cancelAnimationFrame(animationIdRef.current);
        }
        if (renderer && mountRef.current?.contains(renderer.domElement)) {
          mountRef.current.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    } catch (error) {
      console.error('Error initializing Three.js:', error);
    }
  }, [sceneInitialized]);

  // Update 3D model when project changes
  useEffect(() => {
    if (!sceneRef.current || !project || !sceneInitialized) return;

    const scene = sceneRef.current;
    
    // Remove existing building models
    const existingBuildings = scene.children.filter(child => 
      child.userData.type === 'building' || child.userData.type === 'obstacle'
    );
    existingBuildings.forEach(building => scene.remove(building));

    try {
      let roofModel;
      const roofData = project.roofData;
      const buildingHeight = (roofData.floors || 2) * (roofData.floorHeight || 3.0);

      if (project.roofType === 'rectangle') {
        roofModel = generateRectangularRoof(
          roofData.length || 12.5,
          roofData.breadth || 8.0,
          buildingHeight,
          roofData.parapetHeight || 0.9,
          roofData.parapetThickness || 0.2
        );
      } else if (project.roofType === 'polygon' && roofData.baseCoords && roofData.baseCoords.length >= 3) {
        // Convert lat/lon to local coordinates
        const localCoords = roofData.baseCoords.map((coord, index) => ({
          x: (coord.lon - roofData.baseCoords![0].lon) * 111319.9 * Math.cos(coord.lat * Math.PI / 180),
          y: (coord.lat - roofData.baseCoords![0].lat) * 111319.9
        }));
        
        roofModel = generatePolygonalRoof(
          localCoords,
          buildingHeight,
          roofData.parapetHeight || 0.9,
          roofData.parapetThickness || 0.2
        );
      }

      if (roofModel && roofModel.vertices.length > 0) {
        // Create geometry from model data
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(roofModel.vertices, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(roofModel.normals, 3));
        geometry.setIndex(roofModel.faces);
        geometry.computeBoundingSphere();

        // Materials
        const roofMaterial = new THREE.MeshLambertMaterial({ 
          color: 0x607D8B,
          side: THREE.DoubleSide
        });

        const buildingMesh = new THREE.Mesh(geometry, roofMaterial);
        buildingMesh.castShadow = true;
        buildingMesh.receiveShadow = true;
        buildingMesh.userData.type = 'building';
        buildingMesh.rotation.y = (roofData.rotation || 0) * Math.PI / 180 + (modelRotation * Math.PI / 180);
        scene.add(buildingMesh);

        // Add obstacles
        project.obstacles?.forEach((obstacle, index) => {
          const obstacleGeometry = generateObstacleGeometry({
            position: {
              x: (obstacle.position?.x || 0.3) * (roofData.length || 12.5) - (roofData.length || 12.5) / 2,
              y: (obstacle.position?.y || 0.2) * (roofData.breadth || 8.0) - (roofData.breadth || 8.0) / 2,
              z: buildingHeight + (roofData.parapetHeight || 0.9)
            },
            dimensions: obstacle.dimensions || {},
            type: obstacle.type
          });

          if (obstacleGeometry.vertices.length > 0) {
            const obstacleBufferGeometry = new THREE.BufferGeometry();
            obstacleBufferGeometry.setAttribute('position', new THREE.Float32BufferAttribute(obstacleGeometry.vertices, 3));
            obstacleBufferGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(obstacleGeometry.normals, 3));
            obstacleBufferGeometry.setIndex(obstacleGeometry.faces);

            let obstacleMaterial;
            if (obstacle.name.includes('AC')) {
              obstacleMaterial = new THREE.MeshLambertMaterial({ color: 0xFF9800 });
            } else if (obstacle.name.includes('Vent')) {
              obstacleMaterial = new THREE.MeshLambertMaterial({ color: 0x4CAF50 });
            } else {
              obstacleMaterial = new THREE.MeshLambertMaterial({ color: 0x2196F3 });
            }

            const obstacleMesh = new THREE.Mesh(obstacleBufferGeometry, obstacleMaterial);
            obstacleMesh.castShadow = true;
            obstacleMesh.userData.type = 'obstacle';
            obstacleMesh.userData.obstacleId = obstacle.id;
            scene.add(obstacleMesh);
          }
        });
      }
    } catch (error) {
      console.error('Error generating 3D model:', error);
    }
  }, [project, modelRotation, sceneInitialized]);

  // Handle camera view changes
  const handleCameraView = (view: string) => {
    if (!cameraRef.current) return;
    
    const camera = cameraRef.current;
    setCameraView(view);
    
    switch (view) {
      case 'home':
        camera.position.set(15, 12, 15);
        camera.lookAt(0, 0, 0);
        break;
      case 'top':
        camera.position.set(0, 25, 0);
        camera.lookAt(0, 0, 0);
        break;
      case 'front':
        camera.position.set(0, 5, 20);
        camera.lookAt(0, 0, 0);
        break;
    }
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
    if (!project || !sceneRef.current) return;
    
    try {
      if (format === 'gltf') {
        const obstacles = project.obstacles?.map(obstacle => ({
          position: {
            x: obstacle.position?.x || 0,
            y: obstacle.position?.y || 0,
            z: (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0)
          },
          dimensions: obstacle.dimensions || {},
          type: obstacle.type as "rectangle" | "circle" | "polygon"
        })) || [];
        
        const roofModel = project.roofType === 'rectangle' 
          ? generateRectangularRoof(
              project.roofData.length || 12.5,
              project.roofData.breadth || 8.0,
              (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0),
              project.roofData.parapetHeight || 0.9,
              project.roofData.parapetThickness || 0.2
            )
          : { vertices: [], faces: [], normals: [], uvs: [] };
          
        const gltfData = exportToGLTF(roofModel, obstacles);
        
        // Create download
        const blob = new Blob([gltfData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.name || 'roof-model'}.gltf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
      } else if (format === 'obj') {
        const obstacles = project.obstacles?.map(obstacle => ({
          position: {
            x: obstacle.position?.x || 0,
            y: obstacle.position?.y || 0,
            z: (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0)
          },
          dimensions: obstacle.dimensions || {},
          type: obstacle.type as "rectangle" | "circle" | "polygon"
        })) || [];
        
        const roofModel = project.roofType === 'rectangle' 
          ? generateRectangularRoof(
              project.roofData.length || 12.5,
              project.roofData.breadth || 8.0,
              (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0),
              project.roofData.parapetHeight || 0.9,
              project.roofData.parapetThickness || 0.2
            )
          : { vertices: [], faces: [], normals: [], uvs: [] };
          
        const objData = exportToOBJ(roofModel, obstacles);
        
        // Create download
        const blob = new Blob([objData], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.name || 'roof-model'}.obj`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
      } else if (format === 'json') {
        const projectData = JSON.stringify(project, null, 2);
        const blob = new Blob([projectData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.name || 'roof-project'}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const convertValue = (value: number) => {
    return convertUnits(value, "meters", units);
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
    : project.roofData.baseCoords?.length ? 
        Math.abs(project.roofData.baseCoords.reduce((sum, coord, i) => {
          const j = (i + 1) % project.roofData.baseCoords!.length;
          return sum + (coord.lat * project.roofData.baseCoords![j].lon - project.roofData.baseCoords![j].lat * coord.lon);
        }, 0) * 0.5 * 111319.9 * 111319.9) : 0;

  const totalHeight = (project.roofData.floors || 2) * (project.roofData.floorHeight || 3.0) + (project.roofData.parapetHeight || 0.9);

  return (
    <div className="w-1/2 relative bg-gradient-to-br from-slate-700 to-slate-800">
      {/* 3D Viewport Controls */}
      <Card className="absolute top-4 right-4 z-20 backdrop-blur-md bg-card/95 border-border/50 shadow-lg">
        <CardContent className="p-3">
          <div className="text-sm font-medium text-foreground mb-2">3D Controls</div>
          <div className="grid grid-cols-4 gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCameraView("home")}
              className="p-2"
              title="Reset View"
              data-testid="button-reset-view"
            >
              <Home className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCameraView("top")}
              className="p-2"
              title="Top View"
              data-testid="button-top-view"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCameraView("front")}
              className="p-2"
              title="Front View"
              data-testid="button-front-view"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setModelRotation(modelRotation + 15)}
              className="p-2"
              title="Rotate Model"
              data-testid="button-rotate-model"
            >
              <RotateCw className="h-4 w-4" />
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

      {/* 3D Viewport Mount Point */}
      <div
        ref={mountRef}
        className="w-full h-full"
        data-testid="3d-viewport"
      />

      {/* Lighting Indicator */}
      <div className="absolute top-8 right-8 text-white/40 text-xs flex items-center">
        <Sun className="mr-1 h-3 w-3" />
        Realistic Lighting
      </div>

      {/* Model Status */}
      <div className="absolute bottom-8 right-8 text-white/60 text-xs flex items-center">
        <Move3d className="mr-1 h-3 w-3" />
        Camera: {cameraView} • Rotation: {modelRotation}°
      </div>
    </div>
  );
}