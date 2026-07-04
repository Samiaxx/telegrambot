import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, ArrowRight, Clock, Zap, Timer, AlarmClock, Calendar, Settings2 } from "lucide-react";
import {
  useListSchedules,
  useCreateSchedule,
  useUpdateSchedule,
  useDeleteSchedule,
  getListSchedulesQueryKey,
  useListSources,
  useListChannels
} from "@workspace/api-client-react";
import { type Schedule } from "@workspace/api-zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, Controller } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";

const PRESETS = [
  {
    label: "Every Minute",
    sublabel: "For testing only",
    cron: "* * * * *",
    icon: Zap,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10 border-yellow-400/30",
    activeBg: "bg-yellow-400/20 border-yellow-400",
  },
  {
    label: "Every 30 Min",
    sublabel: "Twice per hour",
    cron: "*/30 * * * *",
    icon: Timer,
    color: "text-blue-400",
    bg: "bg-blue-400/10 border-blue-400/30",
    activeBg: "bg-blue-400/20 border-blue-400",
  },
  {
    label: "Every Hour",
    sublabel: "24 posts/day max",
    cron: "0 * * * *",
    icon: Clock,
    color: "text-cyan-400",
    bg: "bg-cyan-400/10 border-cyan-400/30",
    activeBg: "bg-cyan-400/20 border-cyan-400",
  },
  {
    label: "Every 2 Hours",
    sublabel: "12 posts/day max",
    cron: "0 */2 * * *",
    icon: Clock,
    color: "text-teal-400",
    bg: "bg-teal-400/10 border-teal-400/30",
    activeBg: "bg-teal-400/20 border-teal-400",
  },
  {
    label: "Every 6 Hours",
    sublabel: "4 posts/day max",
    cron: "0 */6 * * *",
    icon: AlarmClock,
    color: "text-purple-400",
    bg: "bg-purple-400/10 border-purple-400/30",
    activeBg: "bg-purple-400/20 border-purple-400",
  },
  {
    label: "Once Daily",
    sublabel: "Every day at 9am",
    cron: "0 9 * * *",
    icon: Calendar,
    color: "text-pink-400",
    bg: "bg-pink-400/10 border-pink-400/30",
    activeBg: "bg-pink-400/20 border-pink-400",
  },
  {
    label: "Custom",
    sublabel: "Advanced users",
    cron: "custom",
    icon: Settings2,
    color: "text-gray-400",
    bg: "bg-gray-400/10 border-gray-400/30",
    activeBg: "bg-gray-400/20 border-gray-400",
  },
];

function humanCron(expr: string): string {
  const match = PRESETS.find((p) => p.cron === expr && p.cron !== "custom");
  if (match) return match.label;
  return expr;
}

const formSchema = z.object({
  sourceId: z.coerce.number().min(1, "Source is required"),
  channelId: z.coerce.number().min(1, "Channel is required"),
  cronExpression: z.string().min(1, "Schedule is required"),
  enabled: z.boolean().default(true),
});

function SchedulePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const isCustom = !PRESETS.find((p) => p.cron === value && p.cron !== "custom");
  const [customVal, setCustomVal] = useState(isCustom ? value : "");
  const selected = isCustom ? "custom" : value;

  const handlePreset = (cron: string) => {
    if (cron === "custom") {
      onChange(customVal || "");
    } else {
      onChange(cron);
    }
  };

  const handleCustomInput = (v: string) => {
    setCustomVal(v);
    onChange(v);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          const isActive = selected === preset.cron;
          return (
            <button
              key={preset.cron}
              type="button"
              onClick={() => handlePreset(preset.cron)}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:scale-[1.02] active:scale-[0.99]",
                isActive ? preset.activeBg : preset.bg
              )}
            >
              <div className={cn("shrink-0", preset.color)}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className={cn("text-sm font-semibold leading-tight", isActive ? "text-foreground" : "text-muted-foreground")}>
                  {preset.label}
                </p>
                <p className="text-xs text-muted-foreground truncate">{preset.sublabel}</p>
              </div>
            </button>
          );
        })}
      </div>

      {(selected === "custom" || isCustom) && (
        <div className="space-y-1 pt-1">
          <label className="text-xs text-muted-foreground font-medium">Custom cron expression</label>
          <Input
            className="font-mono text-sm"
            placeholder="0 */3 * * *"
            value={customVal}
            onChange={(e) => handleCustomInput(e.target.value)}
            autoFocus
          />
          <p className="text-xs text-muted-foreground">Format: minute hour day month weekday</p>
        </div>
      )}

      {value && selected !== "custom" && (
        <div className="flex items-center gap-2 rounded-lg bg-primary/10 border border-primary/20 px-3 py-2">
          <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs text-primary font-medium">
            Selected: <span className="font-mono">{value}</span>
          </span>
        </div>
      )}
    </div>
  );
}

export default function Schedules() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: schedules, isLoading } = useListSchedules();
  const { data: sources } = useListSources();
  const { data: channels } = useListChannels();

  const createMutation = useCreateSchedule({
    mutation: {
      onSuccess: () => {
        toast({ title: "Schedule created" });
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to create schedule", description: err.message, variant: "destructive" })
    }
  });

  const updateMutation = useUpdateSchedule({
    mutation: {
      onSuccess: () => {
        toast({ title: "Schedule updated" });
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to update schedule", description: err.message, variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteSchedule({
    mutation: {
      onSuccess: () => {
        toast({ title: "Schedule deleted" });
        queryClient.invalidateQueries({ queryKey: getListSchedulesQueryKey() });
      },
      onError: (err: any) => toast({ title: "Failed to delete schedule", description: err.message, variant: "destructive" })
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      sourceId: 0,
      channelId: 0,
      cronExpression: "0 * * * *",
      enabled: true,
    },
  });

  const openAddDialog = () => {
    setEditingSchedule(null);
    form.reset({
      sourceId: sources?.[0]?.id || 0,
      channelId: channels?.[0]?.id || 0,
      cronExpression: "0 * * * *",
      enabled: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    form.reset({
      sourceId: schedule.sourceId,
      channelId: schedule.channelId,
      cronExpression: schedule.cronExpression,
      enabled: schedule.enabled,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (editingSchedule) {
      updateMutation.mutate({ id: editingSchedule.id, data: { cronExpression: values.cronExpression, enabled: values.enabled } });
    } else {
      createMutation.mutate({ data: values });
    }
  };

  const toggleEnabled = (schedule: Schedule, enabled: boolean) => {
    updateMutation.mutate({ id: schedule.id, data: { enabled } });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Schedules</h1>
          <p className="text-muted-foreground mt-1">Link sources to channels with automatic posting schedules.</p>
        </div>
        <Button onClick={openAddDialog} className="gap-2" data-testid="button-add-schedule">
          <Plus className="w-4 h-4" />
          Add Schedule
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Routing</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="p-6">
                    <div className="space-y-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : !schedules || schedules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    No schedules configured. Add one to link a source to a channel.
                  </TableCell>
                </TableRow>
              ) : (
                schedules.map((schedule) => (
                  <TableRow key={schedule.id}>
                    <TableCell className="pl-6">
                      <div className="flex items-center gap-3">
                        <span className="font-medium bg-secondary text-secondary-foreground px-2 py-1 rounded text-sm max-w-[200px] truncate">
                          {schedule.sourceName || `Source #${schedule.sourceId}`}
                        </span>
                        <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium border border-border px-2 py-1 rounded text-sm max-w-[200px] truncate">
                          {schedule.channelName || `Channel #${schedule.channelId}`}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-sm text-foreground">{humanCron(schedule.cronExpression)}</span>
                        <span className="font-mono text-xs text-muted-foreground">{schedule.cronExpression}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={schedule.enabled}
                          onCheckedChange={(c) => toggleEnabled(schedule, c)}
                          disabled={updateMutation.isPending}
                        />
                        <span className="text-xs text-muted-foreground">
                          {schedule.enabled ? "Active" : "Paused"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(schedule)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => {
                          if (confirm("Are you sure you want to delete this schedule?")) {
                            deleteMutation.mutate({ id: schedule.id });
                          }
                        }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editingSchedule ? "Edit Schedule" : "Add Schedule"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {!editingSchedule && (
                <>
                  <FormField
                    control={form.control}
                    name="sourceId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Content Source</FormLabel>
                        <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? field.value.toString() : ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a source" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {sources?.map(s => (
                              <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="channelId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Destination Channel</FormLabel>
                        <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? field.value.toString() : ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a channel" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {channels?.map(c => (
                              <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <FormField
                control={form.control}
                name="cronExpression"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posting Frequency</FormLabel>
                    <FormControl>
                      <SchedulePicker value={field.value} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="enabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <p className="text-xs text-muted-foreground">Start posting immediately after saving</p>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter className="mt-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingSchedule ? "Update Schedule" : "Create Schedule"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
