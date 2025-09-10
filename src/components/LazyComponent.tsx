import { memo, lazy, Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

// Higher-order component for lazy loading with optimized loading states
export const withLazyLoading = <P extends Record<string, any>>(
  importFunc: () => Promise<{ default: React.ComponentType<P> }>,
  LoadingSkeleton?: React.ComponentType
) => {
  const LazyComponent = lazy(importFunc);
  
  return memo((props: P) => (
    <Suspense fallback={LoadingSkeleton ? <LoadingSkeleton /> : <DefaultSkeleton />}>
      <LazyComponent {...(props as any)} />
    </Suspense>
  ));
};

const DefaultSkeleton = () => (
  <div className="space-y-4 p-4">
    <Skeleton className="h-8 w-full" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/2" />
  </div>
);

export default withLazyLoading;