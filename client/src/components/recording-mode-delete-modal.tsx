import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface RecordingMode {
  id: number;
  category: string;
  type: string;
  subType: string[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  recordingMode: RecordingMode | null;
  isLoading: boolean;
}

export default function RecordingModeDeleteModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  recordingMode, 
  isLoading 
}: Props) {
  if (!recordingMode) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Recording Mode</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>Are you sure you want to delete this recording mode?</p>
            <div className="bg-gray-50 p-3 rounded-md border">
              <div className="text-sm">
                <strong>Category:</strong> {recordingMode.category}
              </div>
              <div className="text-sm">
                <strong>Type:</strong> {recordingMode.type}
              </div>
              {recordingMode.subType && recordingMode.subType.length > 0 && (
                <div className="text-sm">
                  <strong>Sub Types:</strong> {recordingMode.subType.join(', ')}
                </div>
              )}
            </div>
            <p className="text-red-600 font-medium">
              This action cannot be undone.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            {isLoading ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}