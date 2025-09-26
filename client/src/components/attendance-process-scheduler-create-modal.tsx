import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { X } from "lucide-react";

interface SchedulerItem {
  id: number;
  name: string;
  type: string;
  frequency: number;
  time_slots: any;
  enable_provisional_attendance: boolean;
}

interface CreateSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: SchedulerItem | null;
}

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.string().min(1, "Type is required"),
  frequency: z.string().min(1, "Frequency is required"),
  slot1Hours: z.string().min(1, "Hours required"),
  slot1Minutes: z.string().min(1, "Minutes required"),
  slot1AmPm: z.string().min(1, "AM/PM required"),
  slot2Hours: z.string().min(1, "Hours required"),
  slot2Minutes: z.string().min(1, "Minutes required"),
  slot2AmPm: z.string().min(1, "AM/PM required"),
  slot3Hours: z.string().min(1, "Hours required"),
  slot3Minutes: z.string().min(1, "Minutes required"),
  slot3AmPm: z.string().min(1, "AM/PM required"),
  slot4Hours: z.string().min(1, "Hours required"),
  slot4Minutes: z.string().min(1, "Minutes required"),
  slot4AmPm: z.string().min(1, "AM/PM required"),
  slot5Hours: z.string().min(1, "Hours required"),
  slot5Minutes: z.string().min(1, "Minutes required"),
  slot5AmPm: z.string().min(1, "AM/PM required"),
  slot6Hours: z.string().min(1, "Hours required"),
  slot6Minutes: z.string().min(1, "Minutes required"),
  slot6AmPm: z.string().min(1, "AM/PM required"),
  enableProvisionalAttendance: z.boolean().default(false),
});

const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

export default function AttendanceProcessSchedulerCreateModal({ isOpen, onClose, editingItem }: CreateSchedulerModalProps) {
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      type: "",
      frequency: "",
      slot1Hours: "00",
      slot1Minutes: "00",
      slot1AmPm: "AM",
      slot2Hours: "00",
      slot2Minutes: "00",
      slot2AmPm: "AM",
      slot3Hours: "00",
      slot3Minutes: "00",
      slot3AmPm: "AM",
      slot4Hours: "00",
      slot4Minutes: "00",
      slot4AmPm: "AM",
      slot5Hours: "00",
      slot5Minutes: "00",
      slot5AmPm: "AM",
      slot6Hours: "00",
      slot6Minutes: "00",
      slot6AmPm: "AM",
      enableProvisionalAttendance: false,
    },
  });

  useEffect(() => {
    if (editingItem && isOpen) {
      const timeSlots = editingItem.time_slots || {};
      form.reset({
        name: editingItem.name,
        type: editingItem.type,
        frequency: editingItem.frequency.toString(),
        slot1Hours: timeSlots.slot1?.hours || "00",
        slot1Minutes: timeSlots.slot1?.minutes || "00",
        slot1AmPm: timeSlots.slot1?.ampm || "AM",
        slot2Hours: timeSlots.slot2?.hours || "00",
        slot2Minutes: timeSlots.slot2?.minutes || "00",
        slot2AmPm: timeSlots.slot2?.ampm || "AM",
        slot3Hours: timeSlots.slot3?.hours || "00",
        slot3Minutes: timeSlots.slot3?.minutes || "00",
        slot3AmPm: timeSlots.slot3?.ampm || "AM",
        slot4Hours: timeSlots.slot4?.hours || "00",
        slot4Minutes: timeSlots.slot4?.minutes || "00",
        slot4AmPm: timeSlots.slot4?.ampm || "AM",
        slot5Hours: timeSlots.slot5?.hours || "00",
        slot5Minutes: timeSlots.slot5?.minutes || "00",
        slot5AmPm: timeSlots.slot5?.ampm || "AM",
        slot6Hours: timeSlots.slot6?.hours || "00",
        slot6Minutes: timeSlots.slot6?.minutes || "00",
        slot6AmPm: timeSlots.slot6?.ampm || "AM",
        enableProvisionalAttendance: editingItem.enable_provisional_attendance,
      });
    } else if (!editingItem && isOpen) {
      form.reset({
        name: "",
        type: "",
        frequency: "",
        slot1Hours: "00",
        slot1Minutes: "00",
        slot1AmPm: "AM",
        slot2Hours: "00",
        slot2Minutes: "00",
        slot2AmPm: "AM",
        slot3Hours: "00",
        slot3Minutes: "00",
        slot3AmPm: "AM",
        slot4Hours: "00",
        slot4Minutes: "00",
        slot4AmPm: "AM",
        slot5Hours: "00",
        slot5Minutes: "00",
        slot5AmPm: "AM",
        slot6Hours: "00",
        slot6Minutes: "00",
        slot6AmPm: "AM",
        enableProvisionalAttendance: false,
      });
    }
  }, [editingItem, isOpen]);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("🔥 MUTATION FN - Starting with data:", data);
      console.log("🔐 MUTATION FN - localStorage orgAuth check:", localStorage.getItem('orgAuth'));
      
      const url = editingItem 
        ? `/api/attendance-process-scheduler/${editingItem.id}`
        : "/api/attendance-process-scheduler";
      
      const timeSlots = {
        slot1: { hours: data.slot1Hours, minutes: data.slot1Minutes, ampm: data.slot1AmPm },
        slot2: { hours: data.slot2Hours, minutes: data.slot2Minutes, ampm: data.slot2AmPm },
        slot3: { hours: data.slot3Hours, minutes: data.slot3Minutes, ampm: data.slot3AmPm },
        slot4: { hours: data.slot4Hours, minutes: data.slot4Minutes, ampm: data.slot4AmPm },
        slot5: { hours: data.slot5Hours, minutes: data.slot5Minutes, ampm: data.slot5AmPm },
        slot6: { hours: data.slot6Hours, minutes: data.slot6Minutes, ampm: data.slot6AmPm },
      };
      
      console.log("📦 MUTATION FN - About to import apiRequest");
      const { apiRequest } = await import("@/lib/queryClient");
      console.log("✅ MUTATION FN - Successfully imported apiRequest");
      
      // Convert timeSlots to required slots format
      const slots = Object.values(timeSlots).filter(slot => 
        slot && slot.hours !== "00" && slot.minutes !== "00"
      ).map(slot => ({
        hour: parseInt(slot.hours),
        minute: parseInt(slot.minutes), 
        period: slot.ampm
      }));
      
      const payload = {
        name: data.name,
        type: data.type,
        frequency: parseInt(data.frequency),
        slots: slots, // Use slots instead of timeSlots
        optionalCheckbox: data.enableProvisionalAttendance || false,
      };
      
      console.log("📤 MUTATION FN - About to call apiRequest with:", { method: editingItem ? "PUT" : "POST", url, payload });
      
      const response = await apiRequest(
        editingItem ? "PUT" : "POST", 
        url, 
        payload
      );
      
      console.log("📥 MUTATION FN - API response received:", response);
      
      if (!response.ok) {
        throw new Error('Failed to save attendance process scheduler');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/attendance-process-scheduler"] });
      toast({
        title: "Success",
        description: editingItem 
          ? "Attendance process scheduler updated successfully"
          : "Attendance process scheduler created successfully",
      });
      onClose();
    },
    onError: (error) => {
      console.error("❌ MUTATION ERROR:", error);
      console.error("❌ MUTATION ERROR - Full error details:", JSON.stringify(error, null, 2));
      toast({
        title: "Error",
        description: error.message || "Failed to save attendance process scheduler",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createMutation.mutate(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <DialogTitle className="text-xl font-semibold text-blue-600">
            {editingItem ? "Edit" : "Create"} Attendance Process Scheduler
          </DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Frequency 3" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Daily" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Daily">Daily</SelectItem>
                        <SelectItem value="Weekly">Weekly</SelectItem>
                        <SelectItem value="Monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Frequency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="06" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, i) => (
                          <SelectItem key={i} value={(i + 1).toString()}>
                            {(i + 1).toString().padStart(2, '0')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="text-sm text-gray-600 italic">
              *Time Slots Starts from 12:30AM and Ends At 11:30PM
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Slot 1 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 1</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot1Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot1Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot1AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Slot 2 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 2</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot2Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot2Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot2AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Slot 3 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 3</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot3Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot3Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot3AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Slot 4 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 4</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot4Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot4Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot4AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Slot 5 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 5</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot5Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot5Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot5AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Slot 6 */}
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Slot 6</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-sm text-gray-600">Hours</label>
                    <FormField
                      control={form.control}
                      name="slot6Hours"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {hours.map((hour) => (
                              <SelectItem key={hour} value={hour}>{hour}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Minutes</label>
                    <FormField
                      control={form.control}
                      name="slot6Minutes"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {minutes.map((minute) => (
                              <SelectItem key={minute} value={minute}>{minute}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">AM/PM</label>
                    <FormField
                      control={form.control}
                      name="slot6AmPm"
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="AM">AM</SelectItem>
                            <SelectItem value="PM">PM</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

            <FormField
              control={form.control}
              name="enableProvisionalAttendance"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Enable Provisional Attendance</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-4 pt-6">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="px-8"
              >
                Clear
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="px-8 bg-blue-500 hover:bg-blue-600 text-white"
              >
                {createMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}