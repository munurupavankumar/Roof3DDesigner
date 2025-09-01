import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  Box, 
  Square, 
  Pentagon, 
  Save, 
  Download, 
  Undo, 
  Redo 
} from "lucide-react";

interface HeaderProps {
  mode: "rectangle" | "polygon";
  onModeChange: (mode: "rectangle" | "polygon") => void;
  units: "meters" | "feet";
  onUnitsChange: (units: "meters" | "feet") => void;
  onSave: () => void;
  onExport: (format: string) => void;
  isSaving: boolean;
  isExporting: boolean;
  hasUnsavedChanges: boolean;
}

export default function Header({
  mode,
  onModeChange,
  units,
  onUnitsChange,
  onSave,
  onExport,
  isSaving,
  isExporting,
  hasUnsavedChanges,
}: HeaderProps) {
  return (
    <header className="bg-card border-b border-border px-6 py-4 flex items-center justify-between shadow-sm">
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Box className="text-primary-foreground h-4 w-4" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Roof 3D Designer</h1>
        </div>
        
        {/* Mode Switcher */}
        <div className="flex bg-muted rounded-lg p-1">
          <Button
            variant={mode === "rectangle" ? "default" : "ghost"}
            size="sm"
            onClick={() => onModeChange("rectangle")}
            className="px-3 py-1 text-sm font-medium"
            data-testid="button-rectangle-mode"
          >
            <Square className="mr-2 h-3 w-3" />
            Rectangle
          </Button>
          <Button
            variant={mode === "polygon" ? "default" : "ghost"}
            size="sm"
            onClick={() => onModeChange("polygon")}
            className="px-3 py-1 text-sm font-medium"
            data-testid="button-polygon-mode"
          >
            <Pentagon className="mr-2 h-3 w-3" />
            Polygon
          </Button>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Unit Switcher */}
        <div className="flex text-sm rounded-md overflow-hidden border border-border">
          <Button
            variant={units === "meters" ? "default" : "secondary"}
            size="sm"
            onClick={() => onUnitsChange("meters")}
            className="px-3 py-1 rounded-none border-0"
            data-testid="button-units-meters"
          >
            m
          </Button>
          <Button
            variant={units === "feet" ? "default" : "secondary"}
            size="sm"
            onClick={() => onUnitsChange("feet")}
            className="px-3 py-1 rounded-none border-0"
            data-testid="button-units-feet"
          >
            ft
          </Button>
        </div>
        
        <Separator orientation="vertical" className="h-6" />
        
        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            className="p-2"
            data-testid="button-undo"
          >
            <Undo className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="p-2"
            data-testid="button-redo"
          >
            <Redo className="h-4 w-4" />
          </Button>
          
          <Separator orientation="vertical" className="h-6" />
          
          <Button
            onClick={() => onExport("gltf")}
            disabled={isExporting}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
            data-testid="button-export"
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? "Exporting..." : "Export"}
          </Button>
          
          <Button
            onClick={onSave}
            disabled={isSaving}
            variant={hasUnsavedChanges ? "default" : "secondary"}
            data-testid="button-save"
          >
            <Save className="mr-2 h-4 w-4" />
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </header>
  );
}
