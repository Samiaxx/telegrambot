import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Globe, MessageCircle, Languages, Tag, BarChart2 } from "lucide-react";
import {
  useListSources,
  useCreateSource,
  useUpdateSource,
  useDeleteSource,
  getListSourcesQueryKey,
} from "@workspace/api-client-react";
import { type Source } from "@workspace/api-zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const LANGUAGES = [
  "English", "Turkish", "Arabic", "Spanish", "French",
  "German", "Portuguese", "Russian", "Indonesian", "Italian",
];

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["website", "telegram_group"]),
  url: z.string().min(1, "URL is required"),
  fetchIntervalMinutes: z.coerce.number().min(1).max(1440),
  rewriteStyle: z.enum(["light", "moderate", "heavy"]),
  language: z.string().min(1),
  topicKeywords: z.string().default(""),
  priority: z.coerce.number().min(1).max(10).default(5),
  enabled: z.boolean().default(true),
});

type FormValues = z.infer<typeof formSchema>;

const defaultValues: FormValues = {
  name: "",
  type: "telegram_group",
  url: "",
  fetchIntervalMinutes: 60,
  rewriteStyle: "moderate",
  language: "English",
  topicKeywords: "",
  priority: 5,
  enabled: true,
};

export default function Sources() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingSource, setEditingSource] = useState<Source | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: sources, isLoading } = useListSources();

  const createMutation = useCreateSource({
    mutation: {
      onSuccess: () => {
        toast({ title: "Source created" });
        queryClient.invalidateQueries({ queryKey: getListSourcesQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to create source", description: err.message, variant: "destructive" })
    }
  });

  const updateMutation = useUpdateSource({
    mutation: {
      onSuccess: () => {
        toast({ title: "Source updated" });
        queryClient.invalidateQueries({ queryKey: getListSourcesQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to update source", description: err.message, variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteSource({
    mutation: {
      onSuccess: () => {
        toast({ title: "Source deleted" });
        queryClient.invalidateQueries({ queryKey: getListSourcesQueryKey() });
      },
      onError: (err: any) => toast({ title: "Failed to delete source", description: err.message, variant: "destructive" })
    }
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const openAddDialog = () => {
    setEditingSource(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const openEditDialog = (source: Source) => {
    setEditingSource(source);
    form.reset({
      name: source.name,
      type: source.type,
      url: source.url,
      fetchIntervalMinutes: source.fetchIntervalMinutes,
      rewriteStyle: source.rewriteStyle,
      language: source.language ?? "English",
      topicKeywords: source.topicKeywords ?? "",
      priority: source.priority ?? 5,
      enabled: source.enabled,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: FormValues) => {
    if (editingSource) {
      updateMutation.mutate({ id: editingSource.id, data: values });
    } else {
      createMutation.mutate({ data: values });
    }
  };

  const toggleEnabled = (source: Source, enabled: boolean) => {
    updateMutation.mutate({ id: source.id, data: { enabled } });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sources</h1>
          <p className="text-muted-foreground mt-1">Manage content sources. Each source can have its own language, topics, and priority.</p>
        </div>
        <Button onClick={openAddDialog} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Source
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Source</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Topics</TableHead>
                <TableHead>Style</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Fetched</TableHead>
                <TableHead className="text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="p-6">
                    <div className="space-y-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : !sources || sources.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    No sources configured. Add one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                sources.map((source) => (
                  <TableRow key={source.id}>
                    <TableCell className="pl-6 font-medium">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          {source.type === "website"
                            ? <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                            : <MessageCircle className="w-3.5 h-3.5 text-primary shrink-0" />}
                          <span>{source.name}</span>
                        </div>
                        <span className="text-xs text-muted-foreground truncate max-w-[200px] pl-5">{source.url}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <Languages className="w-3.5 h-3.5 text-muted-foreground" />
                        {source.language ?? "English"}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[160px]">
                      {source.topicKeywords ? (
                        <span className="text-xs text-muted-foreground truncate block">{source.topicKeywords}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground/40 italic">all topics</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-mono text-xs">{source.rewriteStyle}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <BarChart2 className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-sm font-semibold">{source.priority ?? 5}</span>
                        <span className="text-xs text-muted-foreground">/10</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={source.enabled}
                          onCheckedChange={(c) => toggleEnabled(source, c)}
                          disabled={updateMutation.isPending}
                        />
                        <span className="text-xs text-muted-foreground">
                          {source.enabled ? "Active" : "Paused"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {source.lastFetchedAt ? format(new Date(source.lastFetchedAt), "MMM d, HH:mm") : "Never"}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(source)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => {
                          if (confirm("Delete this source?")) deleteMutation.mutate({ id: source.id });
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
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSource ? "Edit Source" : "Add Source"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input placeholder="Cointelegraph" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="telegram_group">Telegram Group</SelectItem>
                        <SelectItem value="website">Website</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="language" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Output Language</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        {LANGUAGES.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="url" render={({ field }) => (
                <FormItem>
                  <FormLabel>URL</FormLabel>
                  <FormControl><Input placeholder="https://t.me/cointelegraph" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="topicKeywords" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Tag className="w-3.5 h-3.5" /> Topic Keywords <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                  <FormControl><Input placeholder="bitcoin, ethereum, crypto, BTC" {...field} /></FormControl>
                  <FormDescription className="text-xs">Comma-separated. Posts not matching these topics will be skipped. Leave empty to allow all topics.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="rewriteStyle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rewrite Style</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="light">Light — minimal changes</SelectItem>
                        <SelectItem value="moderate">Moderate — fresh rewrite</SelectItem>
                        <SelectItem value="heavy">Heavy — completely new</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="fetchIntervalMinutes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fetch Interval (min)</FormLabel>
                    <FormControl><Input type="number" min={1} max={1440} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="priority" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center justify-between">
                    <span className="flex items-center gap-2"><BarChart2 className="w-3.5 h-3.5" /> Priority</span>
                    <span className="text-primary font-bold">{field.value}/10</span>
                  </FormLabel>
                  <FormControl>
                    <Slider
                      min={1} max={10} step={1}
                      value={[field.value]}
                      onValueChange={([v]) => field.onChange(v)}
                      className="py-1"
                    />
                  </FormControl>
                  <FormDescription className="text-xs">Higher priority sources are fetched first when multiple sources are due.</FormDescription>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="enabled" render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                  <div>
                    <FormLabel>Active</FormLabel>
                    <FormDescription className="text-xs">Enable fetching from this source</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )} />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingSource ? "Update Source" : "Create Source"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
