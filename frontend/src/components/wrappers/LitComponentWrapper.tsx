'use client';

import { useEffect, useState } from 'react';

interface LitWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function LitComponentWrapper({ children, fallback }: LitWrapperProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isClient, setIsClient] = useState(typeof window !== 'undefined');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ensure we're on the client side
    console.log('LitComponentWrapper: useEffect running, isClient:', typeof window !== 'undefined');
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) {
      console.log('LitComponentWrapper: Not on client side yet');
      return;
    }
    
    console.log('LitComponentWrapper: Starting to load Lit components');
    
    // Import Lit components dynamically only on client side
    Promise.all([
      import('@/components/lit'),
      import('@/components/test/simple-lit')
    ]).then(() => {
      console.log('LitComponentWrapper: All Lit components loaded successfully');
      // Give a small delay to ensure registration is complete
      setTimeout(() => {
        setIsLoaded(true);
      }, 100);
    }).catch((error) => {
      console.error('LitComponentWrapper: Failed to load Lit components:', error);
      setError(error.message);
    });
  }, [isClient]);

  if (error) {
    return (
      <div className="bg-destructive/10 border border-destructive rounded-lg p-6">
        <div className="text-destructive">
          <h3 className="font-semibold mb-2">Error loading Lit components</h3>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!isClient || !isLoaded) {
    console.log('LitComponentWrapper: Showing loading state', { isClient, isLoaded });
    return fallback || (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-muted rounded mb-4 w-1/3"></div>
          <div className="h-32 bg-muted rounded mb-4"></div>
          <div className="h-10 bg-muted rounded w-1/4"></div>
        </div>
        <div className="text-xs text-muted-foreground mt-2">
          Loading Lit components...
        </div>
      </div>
    );
  }

  console.log('LitComponentWrapper: Rendering children');
  return <div suppressHydrationWarning>{children}</div>;
}