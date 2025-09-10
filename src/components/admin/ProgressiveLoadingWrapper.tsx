import { memo, useState, useEffect, ReactNode } from 'react';
import { AdminTableSkeleton } from './AdminTableSkeleton';

interface ProgressiveLoadingWrapperProps {
  isLoading: boolean;
  children: ReactNode;
  skeletonProps?: {
    rows?: number;
    columns?: number;
    hasActions?: boolean;
    title?: string;
  };
  minimumLoadingTime?: number;
}

export const ProgressiveLoadingWrapper = memo(({ 
  isLoading, 
  children, 
  skeletonProps,
  minimumLoadingTime = 300 
}: ProgressiveLoadingWrapperProps) => {
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      // Ensure minimum loading time for better UX
      const timer = setTimeout(() => {
        setShowSkeleton(false);
      }, minimumLoadingTime);
      
      return () => clearTimeout(timer);
    } else {
      setShowSkeleton(true);
    }
  }, [isLoading, minimumLoadingTime]);

  if (showSkeleton || isLoading) {
    return <AdminTableSkeleton {...skeletonProps} />;
  }

  return <>{children}</>;
});

ProgressiveLoadingWrapper.displayName = 'ProgressiveLoadingWrapper';

export default ProgressiveLoadingWrapper;