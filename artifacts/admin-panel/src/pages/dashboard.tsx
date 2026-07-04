import { useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Play, CheckCircle2, XCircle } from "lucide-react";
import {
  useHealthCheck,
  useGetBotStatus,
  useGetPostStats,
  useTriggerFetch,
  useListPosts,
  getGetBotStatusQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: health, isLoading: healthLoading } = useHealthCheck();
  const { data: botStatus, isLoading: statusLoading } = useGetBotStatus({
    query: { queryKey: getGetBotStatusQueryKey(), refetchInterval: 30000 }
  });
  const { data: stats, isLoading: statsLoading } = useGetPostStats();
  const { data: postsPage, isLoading: postsLoading } = useListPosts({ limit: 5 });

  const triggerFetch = useTriggerFetch({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Manual trigger successful",
          description: data.message || `Posts queued: ${data.postsQueued}`,
        });
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() });
      },
      onError: (err: any) => {
        toast({
          title: "Trigger failed",
          description: err.message || "Could not trigger fetch.",
          variant: "destructive",
        });
      }
    }
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">System status and key metrics overview.</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={health?.status === "ok" ? "default" : "destructive"} className="px-3 py-1 font-mono uppercase">
            {healthLoading ? "Checking..." : health?.status === "ok" ? "System Healthy" : "System Error"}
          </Badge>
          <Button 
            onClick={() => triggerFetch.mutate()} 
            disabled={triggerFetch.isPending}
            className="gap-2"
            data-testid="button-manual-trigger"
          >
            {triggerFetch.isPending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Manual Trigger
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard title="Bot Status" value={botStatus?.running ? "RUNNING" : "STOPPED"} loading={statusLoading} subtitle={botStatus?.uptime ? `Uptime: ${botStatus.uptime}s` : undefined} />
        <MetricCard title="Success Rate" value={stats ? `${(stats.successRate * 100).toFixed(1)}%` : "0%"} loading={statsLoading} subtitle="All time posts" />
        <MetricCard title="Active Sources" value={stats?.activeSourcesCount.toString() || "0"} loading={statsLoading} />
        <MetricCard title="Active Channels" value={stats?.activeChannelsCount.toString() || "0"} loading={statsLoading} />
        <MetricCard title="Posts Today" value={stats?.totalToday.toString() || "0"} loading={statsLoading} />
        <MetricCard title="Posts This Week" value={stats?.totalWeek.toString() || "0"} loading={statsLoading} />
        <MetricCard title="Total Posts" value={stats?.totalAllTime.toString() || "0"} loading={statsLoading} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {postsLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!postsPage?.posts || postsPage.posts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No recent posts found.
                    </TableCell>
                  </TableRow>
                ) : (
                  postsPage.posts.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="whitespace-nowrap font-mono text-sm">
                        {format(new Date(post.publishedAt), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">{post.sourceName || `Source #${post.sourceId}`}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{post.channelName || `Channel #${post.channelId}`}</TableCell>
                      <TableCell>
                        <Badge variant={post.status === "success" ? "default" : post.status === "failed" ? "destructive" : "secondary"}>
                          {post.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ title, value, loading, subtitle }: { title: string, value: string, loading: boolean, subtitle?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <>
            <div className="text-2xl font-bold font-mono">{value}</div>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}
