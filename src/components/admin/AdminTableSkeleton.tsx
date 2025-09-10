import { memo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface AdminTableSkeletonProps {
  rows?: number;
  columns?: number;
  hasActions?: boolean;
  title?: string;
}

export const AdminTableSkeleton = memo(({ 
  rows = 5, 
  columns = 4, 
  hasActions = true,
  title = "Loading data..." 
}: AdminTableSkeletonProps) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Table Header */}
        <div className="border rounded-lg">
          <div className="border-b bg-muted/50 p-3">
            <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, 1fr) ${hasActions ? 'auto' : ''}` }}>
              {Array.from({ length: columns }, (_, i) => (
                <Skeleton key={`header-${i}`} className="h-4 w-20" />
              ))}
              {hasActions && <Skeleton className="h-4 w-16" />}
            </div>
          </div>
          
          {/* Table Rows */}
          <div className="divide-y">
            {Array.from({ length: rows }, (_, rowIndex) => (
              <div key={`row-${rowIndex}`} className="p-3">
                <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, 1fr) ${hasActions ? 'auto' : ''}` }}>
                  {Array.from({ length: columns }, (_, colIndex) => (
                    <div key={`cell-${rowIndex}-${colIndex}`} className="space-y-1">
                      <Skeleton className="h-4 w-full" />
                      {colIndex === 0 && <Skeleton className="h-3 w-2/3 opacity-60" />}
                    </div>
                  ))}
                  {hasActions && (
                    <div className="flex gap-1">
                      <Skeleton className="h-7 w-16" />
                      <Skeleton className="h-7 w-16" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Pagination Skeleton */}
        <div className="flex items-center justify-between mt-4">
          <Skeleton className="h-4 w-32" />
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={`page-${i}`} className="h-8 w-8" />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

AdminTableSkeleton.displayName = 'AdminTableSkeleton';

export default AdminTableSkeleton;