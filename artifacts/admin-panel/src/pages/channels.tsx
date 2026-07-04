import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Send } from "lucide-react";
import {
  useListChannels,
  useCreateChannel,
  useUpdateChannel,
  useDeleteChannel,
  getListChannelsQueryKey,
} from "@workspace/api-client-react";
import { type Channel } from "@workspace/api-zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  telegramId: z.string().min(1, "Telegram ID is required"),
  enabled: z.boolean().default(true),
});

export default function Channels() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: channels, isLoading } = useListChannels();

  const createMutation = useCreateChannel({
    mutation: {
      onSuccess: () => {
        toast({ title: "Channel created" });
        queryClient.invalidateQueries({ queryKey: getListChannelsQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to create channel", description: err.message, variant: "destructive" })
    }
  });

  const updateMutation = useUpdateChannel({
    mutation: {
      onSuccess: () => {
        toast({ title: "Channel updated" });
        queryClient.invalidateQueries({ queryKey: getListChannelsQueryKey() });
        setDialogOpen(false);
      },
      onError: (err: any) => toast({ title: "Failed to update channel", description: err.message, variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteChannel({
    mutation: {
      onSuccess: () => {
        toast({ title: "Channel deleted" });
        queryClient.invalidateQueries({ queryKey: getListChannelsQueryKey() });
      },
      onError: (err: any) => toast({ title: "Failed to delete channel", description: err.message, variant: "destructive" })
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      telegramId: "",
      enabled: true,
    },
  });

  const openAddDialog = () => {
    setEditingChannel(null);
    form.reset({
      name: "",
      telegramId: "",
      enabled: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (channel: Channel) => {
    setEditingChannel(channel);
    form.reset({
      name: channel.name,
      telegramId: channel.telegramId,
      enabled: channel.enabled,
    });
    setDialogOpen(true);
  };

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (editingChannel) {
      updateMutation.mutate({ id: editingChannel.id, data: values });
    } else {
      createMutation.mutate({ data: values });
    }
  };

  const toggleEnabled = (channel: Channel, enabled: boolean) => {
    updateMutation.mutate({ id: channel.id, data: { enabled } });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Channels</h1>
          <p className="text-muted-foreground mt-1">Manage destination Telegram channels.</p>
        </div>
        <Button onClick={openAddDialog} className="gap-2" data-testid="button-add-channel">
          <Plus className="w-4 h-4" />
          Add Channel
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Name</TableHead>
                <TableHead>Telegram ID</TableHead>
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
              ) : !channels || channels.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    No channels configured. Add one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                channels.map((channel) => (
                  <TableRow key={channel.id}>
                    <TableCell className="pl-6 font-medium">
                      <div className="flex items-center gap-2">
                        <Send className="w-4 h-4 text-primary opacity-70" />
                        {channel.name}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{channel.telegramId}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch 
                          checked={channel.enabled} 
                          onCheckedChange={(c) => toggleEnabled(channel, c)}
                          disabled={updateMutation.isPending}
                        />
                        <span className="text-xs text-muted-foreground">
                          {channel.enabled ? "Active" : "Paused"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(channel)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => {
                          if (confirm("Are you sure you want to delete this channel?")) {
                            deleteMutation.mutate({ id: channel.id });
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
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editingChannel ? "Edit Channel" : "Add Channel"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Channel Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Main Broadcast" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="telegramId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telegram Chat ID</FormLabel>
                    <FormControl>
                      <Input placeholder="@channelname or -100123456789" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="enabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm mt-4">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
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
              <DialogFooter className="mt-6">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingChannel ? "Update Channel" : "Create Channel"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
