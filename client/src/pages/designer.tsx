import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Project, InsertProject } from "@shared/schema";
import Header from "@/components/header";
import MapPanel from "@/components/map-panel";
import ViewportPanel from "@/components/viewport-panel";
import StatusBar from "@/components/status-bar";

export default function Designer() {
  const { toast } = useToast();
  
  // Current project state
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [mode, setMode] = useState<"rectangle" | "polygon">("rectangle");
  const [units, setUnits] = useState<"meters" | "feet">("meters");
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Load projects
  const { data: projects, isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: async (projectData: InsertProject) => {
      const response = await apiRequest("POST", "/api/projects", projectData);
      return response.json();
    },
    onSuccess: (newProject: Project) => {
      setCurrentProject(newProject);
      setUnsavedChanges(false);
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Created",
        description: "New project has been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Project> }) => {
      const response = await apiRequest("PUT", `/api/projects/${id}`, updates);
      return response.json();
    },
    onSuccess: (updatedProject: Project) => {
      setCurrentProject(updatedProject);
      setUnsavedChanges(false);
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project Saved",
        description: "Changes have been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Export project mutation
  const exportProjectMutation = useMutation({
    mutationFn: async ({ id, format }: { id: string; format: string }) => {
      const response = await apiRequest("POST", `/api/projects/${id}/export`, { format });
      return response.json();
    },
    onSuccess: (data: { downloadUrl: string }) => {
      // Create download link
      const link = document.createElement("a");
      link.href = data.downloadUrl;
      link.download = data.downloadUrl.split("/").pop() || "export";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Export Complete",
        description: "Your 3D model has been exported successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Export Failed",
        description: "Failed to export project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Initialize default project
  useEffect(() => {
    if (!currentProject) {
      const defaultProject: Partial<Project> = {
        name: "New Roof Project",
        mapCenter: { lat: 37.7749, lon: -122.4194, zoom: 18 },
        roofType: "rectangle",
        roofData: {
          length: 12.5,
          breadth: 8.0,
          rotation: 0,
          floors: 2,
          floorHeight: 3.0,
          parapetHeight: 0.9,
          parapetThickness: 0.2,
        },
        obstacles: [],
      };
      
      // Set as working project but don't save yet
      setCurrentProject(defaultProject as Project);
    }
  }, [currentProject]);

  const handleSaveProject = () => {
    if (!currentProject) return;

    if (currentProject.id) {
      updateProjectMutation.mutate({
        id: currentProject.id,
        updates: currentProject,
      });
    } else {
      createProjectMutation.mutate({
        name: currentProject.name,
        mapCenter: currentProject.mapCenter,
        roofType: currentProject.roofType,
        roofData: currentProject.roofData,
        obstacles: currentProject.obstacles || [],
      });
    }
  };

  const handleExport = (format: string) => {
    if (!currentProject?.id) {
      toast({
        title: "Save Required",
        description: "Please save your project before exporting.",
        variant: "destructive",
      });
      return;
    }

    exportProjectMutation.mutate({
      id: currentProject.id,
      format,
    });
  };

  const handleProjectUpdate = (updates: Partial<Project>) => {
    if (!currentProject) return;
    
    setCurrentProject({
      ...currentProject,
      ...updates,
    });
    setUnsavedChanges(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading designer...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header
        mode={mode}
        onModeChange={setMode}
        units={units}
        onUnitsChange={setUnits}
        onSave={handleSaveProject}
        onExport={handleExport}
        isSaving={createProjectMutation.isPending || updateProjectMutation.isPending}
        isExporting={exportProjectMutation.isPending}
        hasUnsavedChanges={unsavedChanges}
        data-testid="header"
      />
      
      <div className="flex flex-1 overflow-hidden">
        <MapPanel
          project={currentProject}
          mode={mode}
          units={units}
          onProjectUpdate={handleProjectUpdate}
          data-testid="map-panel"
        />
        
        <ViewportPanel
          project={currentProject}
          units={units}
          onProjectUpdate={handleProjectUpdate}
          data-testid="viewport-panel"
        />
      </div>
      
      <StatusBar
        project={currentProject}
        hasUnsavedChanges={unsavedChanges}
        data-testid="status-bar"
      />
    </div>
  );
}
