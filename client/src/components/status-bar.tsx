import { CheckCircle, Clock, Wifi } from "lucide-react";
import type { Project } from "@shared/schema";

interface StatusBarProps {
  project: Project | null;
  hasUnsavedChanges: boolean;
}

export default function StatusBar({ project, hasUnsavedChanges }: StatusBarProps) {
  const getLastSavedText = () => {
    if (!project?.updatedAt) return "Not saved";
    
    const now = new Date();
    const updated = new Date(project.updatedAt);
    const diffMinutes = Math.floor((now.getTime() - updated.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Just saved";
    if (diffMinutes === 1) return "1 minute ago";
    return `${diffMinutes} minutes ago`;
  };

  return (
    <div className="bg-muted border-t border-border px-6 py-2 flex items-center justify-between text-sm">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span data-testid="text-model-status">
            {project ? "Model Generated" : "No Model"}
          </span>
        </div>
        <div className="text-muted-foreground">
          Last saved: <span className="font-mono" data-testid="text-last-saved">{getLastSavedText()}</span>
          {hasUnsavedChanges && <span className="text-amber-600 ml-2">• Unsaved changes</span>}
        </div>
      </div>
      
      <div className="flex items-center space-x-4 text-muted-foreground">
        <span data-testid="text-accuracy">Accuracy: ±1.2%</span>
        <span>•</span>
        <span>Geodesic calculations enabled</span>
        <span>•</span>
        <div className="flex items-center space-x-1">
          <Wifi className="h-3 w-3" />
          <span data-testid="text-status">Ready</span>
        </div>
      </div>
    </div>
  );
}
