import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ArticleSkeletonProps {
  className?: string;
  showProcessingMessage?: boolean;
}

export function ArticleSkeleton({ className, showProcessingMessage = true }: ArticleSkeletonProps) {
  return (
    <Card className={cn("relative overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20", className)}>
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent animate-pulse bg-[length:200%_100%]" />
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-3/4 bg-primary/20" />
            <Skeleton className="h-4 w-1/2 bg-muted/50" />
          </div>
          <Skeleton className="h-20 w-32 rounded-lg bg-muted/30" />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-full bg-muted/50" />
          <Skeleton className="h-4 w-5/6 bg-muted/50" />
          <Skeleton className="h-4 w-4/5 bg-muted/50" />
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-2">
            <Skeleton className="h-8 w-20 bg-primary/20 rounded-md" />
            <Skeleton className="h-8 w-20 bg-muted/30 rounded-md" />
          </div>
          <Skeleton className="h-4 w-16 bg-muted/40" />
        </div>

        {showProcessingMessage && (
          <div className="flex items-center gap-2 pt-2 border-t border-primary/20">
            <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
            <span className="text-sm text-primary font-medium">
              Processing article... it will appear here shortly.
            </span>
          </div>
        )}
      </CardContent>

    </Card>
  );
}