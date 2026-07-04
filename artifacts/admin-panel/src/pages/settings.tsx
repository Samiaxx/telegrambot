import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import {
  useGetSettings,
  useUpdateSettings,
  getGetSettingsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  botEnabled: z.boolean(),
  rewriteEnabled: z.boolean(),
  defaultRewriteStyle: z.enum(["light", "moderate", "heavy"]),
  maxPostsPerHour: z.coerce.number().min(1).max(100),
  includeImages: z.boolean(),
  geminiModel: z.string().min(1),
});

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useGetSettings();

  const updateMutation = useUpdateSettings({
    mutation: {
      onSuccess: () => {
        toast({ title: "Settings saved successfully" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Failed to save settings", description: err.message, variant: "destructive" });
      }
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      botEnabled: true,
      rewriteEnabled: true,
      defaultRewriteStyle: "moderate",
      maxPostsPerHour: 10,
      includeImages: true,
      geminiModel: "gemini-1.5-flash",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        botEnabled: settings.botEnabled,
        rewriteEnabled: settings.rewriteEnabled,
        defaultRewriteStyle: settings.defaultRewriteStyle,
        maxPostsPerHour: settings.maxPostsPerHour,
        includeImages: settings.includeImages,
        geminiModel: settings.geminiModel || "gemini-1.5-flash",
      });
    }
  }, [settings, form]);

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    updateMutation.mutate({ data: values });
  };

  if (isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-10 w-[200px]" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure global bot behavior and AI parameters.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Global Controls</CardTitle>
              <CardDescription>Master switches for the bot's operation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="botEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-sidebar">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-semibold">Master Bot Switch</FormLabel>
                      <FormDescription>
                        Turn off to completely pause all fetching and posting activities.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="maxPostsPerHour"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Posts Per Hour (Global Rate Limit)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormDescription>Prevent spamming channels.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Content Processing</CardTitle>
              <CardDescription>How the bot handles text and media before posting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="rewriteEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-semibold">AI Rewriting</FormLabel>
                      <FormDescription>
                        Process incoming text through Gemini before posting.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-6 pt-2">
                <FormField
                  control={form.control}
                  name="defaultRewriteStyle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Rewrite Style</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="capitalize">
                            <SelectValue placeholder="Select a style" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="light">Light</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="heavy">Heavy</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>Fallback style if a source doesn't specify one.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="geminiModel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gemini Model</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a model" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash (Fast)</SelectItem>
                          <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro (Better quality)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>Model used for text generation.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="includeImages"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base font-semibold">Include Images</FormLabel>
                      <FormDescription>
                        Extract and post the first image found in the source content.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="bg-sidebar/50 py-4 border-t flex justify-end">
              <Button type="submit" disabled={updateMutation.isPending} className="gap-2" data-testid="button-save-settings">
                <Save className="w-4 h-4" />
                {updateMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
