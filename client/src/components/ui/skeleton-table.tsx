import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  showActions?: boolean;
}

export function SkeletonTable({ 
  rows = 5, 
  columns = 6, 
  showHeader = true,
  showActions = true 
}: SkeletonTableProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Table Header */}
          {showHeader && (
            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
              {Array.from({ length: columns }).map((_, index) => (
                <Skeleton key={`header-${index}`} className="h-4 w-full" />
              ))}
            </div>
          )}

          {/* Table Rows */}
          <div className="space-y-3">
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <div 
                key={`row-${rowIndex}`}
                className="grid gap-4 py-3 border-b last:border-0"
                style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}
              >
                {Array.from({ length: columns }).map((_, colIndex) => (
                  <Skeleton 
                    key={`cell-${rowIndex}-${colIndex}`}
                    className="h-4 w-full"
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Actions/Pagination */}
          {showActions && (
            <div className="flex items-center justify-between pt-4 border-t">
              <Skeleton className="h-9 w-32" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-9 w-9" />
                <Skeleton className="h-9 w-9" />
                <Skeleton className="h-9 w-9" />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function SkeletonTableCompact({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div 
          key={index}
          className="flex items-center justify-between p-4 bg-muted/50 rounded-lg"
        >
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}
