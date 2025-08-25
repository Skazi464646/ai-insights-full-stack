'use client';

import { useEffect, useState } from 'react';

interface ClientOnlyWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ClientOnlyWrapper({ children, fallback }: ClientOnlyWrapperProps) {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return fallback || (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-muted rounded mb-4 w-1/3"></div>
          <div className="h-32 bg-muted rounded mb-4"></div>
          <div className="h-10 bg-muted rounded w-1/4"></div>
        </div>
        <div className="text-xs text-muted-foreground mt-2">
          Loading components...
        </div>
      </div>
    );
  }

  return <div suppressHydrationWarning>{children}</div>;
}