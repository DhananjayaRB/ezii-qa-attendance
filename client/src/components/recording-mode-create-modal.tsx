import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

// Category and Type mapping as per your requirements
const categoryTypeMapping = {
  "Biometrics based": [
    "Facial Recognition",
    "IRIS Scan", 
    "Fingerprint"
  ],
  "Card based": [
    "RFID Card",
    "Swipe Card",
    "Smart Card (Chip Based)"
  ],
  "Manual": [
    "Manual Entry Web",
    "Manual Entry Mobile (Without GPS)",
    "Bulk Upload"
  ],
  "GPS based": [
    "Geotag",
    "Geofence"
  ],
  "Network based": [
    "IP Based",
    "IP Based with Geofence"
  ]
};

// Sub-type options for GPS based category
const gpsSubTypes = [
  "Movement Tracking",
  "Image Capture"
];

// Validation schema
const recordingModeSchema = z.object({
  category: z.string().min(1, "Category is required"),
  type: z.string().min(1, "Type is required"),
  subType: z.array(z.string()).optional(),
}).refine((data) => {
  // If category is GPS based, subType must be selected
  if (data.category === "GPS based" && (!data.subType || data.subType.length === 0)) {
    return false;
  }
  return true;
}, {
  message: "Sub Type is required when Category is GPS based",
  path: ["subType"],
});

type RecordingModeFormData = z.infer<typeof recordingModeSchema>;

interface RecordingMode {
  id: number;
  category: string;
  type: string;
  subType: string[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: RecordingMode | null;
}

export default function CreateRecordingModeModal({ isOpen, onClose, editingItem }: Props) {
  const { toast } = useToast();
  const { orgAuth } = useAuth();
  const queryClient = useQueryClient();
  
  const [selectedSubTypes, setSelectedSubTypes] = useState<string[]>([]);

  // Get existing items for validation
  const { data: existingItems = [] } = useQuery({
    queryKey: ["/api/recording-modes"],
    retry: false,
  });

  const form = useForm<RecordingModeFormData>({
    resolver: zodResolver(recordingModeSchema),
    defaultValues: {
      category: "",
      type: "",
      subType: [],
    },
  });

  const selectedCategory = form.watch("category");
  const selectedType = form.watch("type");

  // Get available types based on selected category
  const availableTypes = selectedCategory ? categoryTypeMapping[selectedCategory as keyof typeof categoryTypeMapping] || [] : [];

  // Check if sub type should be visible (only for GPS based)
  const isSubTypeVisible = selectedCategory === "GPS based";

  // Handle sub type selection
  const handleSubTypeToggle = (subType: string) => {
    const newSelectedSubTypes = selectedSubTypes.includes(subType)
      ? selectedSubTypes.filter(st => st !== subType)
      : [...selectedSubTypes, subType];
    
    setSelectedSubTypes(newSelectedSubTypes);
    form.setValue("subType", newSelectedSubTypes);
  };

  // Populate form when editing
  useEffect(() => {
    if (editingItem && isOpen) {
      console.log("🔧 Populating form with:", editingItem);
      // Use setTimeout to ensure form is ready
      setTimeout(() => {
        form.setValue("category", editingItem.category);
        form.setValue("type", editingItem.type);
        form.setValue("subType", editingItem.subType || []);
        setSelectedSubTypes(editingItem.subType || []);
      }, 100);
    } else if (isOpen) {
      form.reset({
        category: "",
        type: "",
        subType: [],
      });
      setSelectedSubTypes([]);
    }
  }, [editingItem, form, isOpen]);

  // Create/Update mutation
  const mutation = useMutation({
    mutationFn: async (data: RecordingModeFormData) => {
      const payload = {
        category: data.category,
        type: data.type,
        subType: data.subType || [],
      };

      console.log("✅ Recording Mode - Saving:", payload);

      const { apiRequest } = await import("@/lib/queryClient");
      
      if (editingItem) {
        // Update existing
        const response = await apiRequest("PUT", `/api/recording-modes/${editingItem.id}`, payload);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(JSON.stringify(errorData));
        }
        
        return response.json();
      } else {
        // Create new
        const response = await apiRequest("POST", "/api/recording-modes", payload);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(JSON.stringify(errorData));
        }
        
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recording-modes"] });
      // Force refetch to ensure table updates
      queryClient.refetchQueries({ queryKey: ["/api/recording-modes"] });
      toast({
        title: "Success",
        description: `Recording mode ${editingItem ? "updated" : "created"} successfully`,
      });
      onClose();
    },
    onError: (error: any) => {
      console.error("Recording mode save error:", error);
      let errorMessage = "Failed to save recording mode";
      
      if (error.message) {
        try {
          const errorData = JSON.parse(error.message);
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RecordingModeFormData) => {
    mutation.mutate(data);
  };

  const handleClear = () => {
    if (editingItem) {
      // Edit mode: revert to last saved values
      form.reset({
        category: editingItem.category,
        type: editingItem.type,
        subType: editingItem.subType || [],
      });
      setSelectedSubTypes(editingItem.subType || []);
    } else {
      // Create mode: reset to default/empty state
      form.reset({
        category: "",
        type: "",
        subType: [],
      });
      setSelectedSubTypes([]);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "Edit Recording Mode" : "Create Recording Mode"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">
              Category <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={selectedCategory} 
              onValueChange={(value) => {
                form.setValue("category", value);
                form.setValue("type", ""); // Reset type when category changes
                form.setValue("subType", []); // Reset subType when category changes
                setSelectedSubTypes([]);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(categoryTypeMapping).map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.category && (
              <p className="text-sm text-red-500">{form.formState.errors.category.message}</p>
            )}
          </div>

          {/* Type */}
          <div className="space-y-2">
            <Label htmlFor="type">
              Type <span className="text-red-500">*</span>
            </Label>
            <Select 
              value={selectedType || ""} 
              onValueChange={(value) => form.setValue("type", value)}
              disabled={!selectedCategory}
              key={`type-${selectedCategory}-${editingItem?.id || 'new'}`}
            >
              <SelectTrigger>
                <SelectValue placeholder={selectedCategory ? "Select type" : "Select category first"} />
              </SelectTrigger>
              <SelectContent>
                {availableTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.type && (
              <p className="text-sm text-red-500">{form.formState.errors.type.message}</p>
            )}
          </div>

          {/* Sub Type (visible only for GPS based) */}
          {isSubTypeVisible && (
            <div className="space-y-2">
              <Label>
                Sub Type <span className="text-red-500">*</span>
              </Label>
              <div className="space-y-2">
                {gpsSubTypes.map((subType) => (
                  <div key={subType} className="flex items-center space-x-2">
                    <Checkbox
                      id={`subtype-${subType}`}
                      checked={selectedSubTypes.includes(subType)}
                      onCheckedChange={() => handleSubTypeToggle(subType)}
                    />
                    <Label htmlFor={`subtype-${subType}`} className="text-sm">
                      {subType}
                    </Label>
                  </div>
                ))}
              </div>
              {form.formState.errors.subType && (
                <p className="text-sm text-red-500">{form.formState.errors.subType.message}</p>
              )}
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClear}
            >
              Clear
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}