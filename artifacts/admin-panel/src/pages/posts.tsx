import { useState } from "react";
import { useListPosts } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ArrowRight, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Posts() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const offset = (page - 1) * limit;

  const { data, isLoading } = useListPosts({ limit, offset });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Posts Log</h1>
        <p className="text-muted-foreground mt-1">History of all published, skipped, and failed posts.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6 w-[150px]">Time</TableHead>
                <TableHead>Routing</TableHead>
                <TableHead className="w-[40%]">Content Preview</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="p-6">
                    <div className="space-y-4">
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : !data?.posts || data.posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                    No posts found.
                  </TableCell>
                </TableRow>
              ) : (
                data.posts.map((post) => (
                  <TableRow key={post.id} className="group">
                    <TableCell className="pl-6 font-mono text-xs whitespace-nowrap text-muted-foreground">
                      {format(new Date(post.publishedAt), "yyyy-MM-dd HH:mm")}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1 text-sm">
                        <span className="font-medium max-w-[150px] truncate" title={post.sourceName || `Source ${post.sourceId}`}>
                          {post.sourceName || `Source #${post.sourceId}`}
                        </span>
                        <div className="flex items-center text-muted-foreground">
                          <ArrowRight className="w-3 h-3 mr-1" />
                          <span className="max-w-[150px] truncate" title={post.channelName || `Channel ${post.channelId}`}>
                            {post.channelName || `Channel #${post.channelId}`}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="line-clamp-2 text-foreground/80 mb-1" title={post.originalText}>
                          <span className="text-xs font-semibold text-muted-foreground mr-2">ORIG:</span>
                          {post.originalText || "(No original text)"}
                        </div>
                        <div className="line-clamp-2 font-medium" title={post.rewrittenText}>
                          <span className="text-xs font-semibold text-primary mr-2">OUT:</span>
                          {post.rewrittenText || "(No rewritten text)"}
                        </div>
                        {post.imageUrl && (
                          <div className="flex items-center mt-1 text-xs text-primary font-medium gap-1">
                            <ImageIcon className="w-3 h-3" /> Image attached
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <Badge 
                          variant={post.status === "success" ? "default" : post.status === "failed" ? "destructive" : "secondary"}
                        >
                          {post.status}
                        </Badge>
                        {post.status === "failed" && post.errorMessage && (
                          <span className="text-[10px] text-destructive max-w-[200px] truncate" title={post.errorMessage}>
                            {post.errorMessage}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {data && data.total > limit && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {offset + 1} to Math.min(offset + limit, data.total) of {data.total} posts
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={offset + limit >= data.total} onClick={() => setPage(p => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
