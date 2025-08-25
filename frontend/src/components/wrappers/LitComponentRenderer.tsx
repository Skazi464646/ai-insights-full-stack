'use client';

import { useEffect, useState } from 'react';

interface LitComponentRendererProps {
  children: React.ReactNode;
}

export default function LitComponentRenderer({ children }: LitComponentRendererProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('LitComponentRenderer: Loading Lit components on client...');
    
    // Import Lit components dynamically only on client side
    Promise.all([
      import('@/components/lit/prompt-editor'),
      import('@/components/lit/model-response-card'),
      import('@/components/test/simple-lit')
    ]).then(() => {
      console.log('LitComponentRenderer: All Lit components loaded successfully');
      // Give a small delay to ensure registration is complete
      setTimeout(() => {
        setIsLoaded(true);
      }, 100);
    }).catch((error) => {
      console.error('LitComponentRenderer: Failed to load Lit components:', error);
      setError(error.message);
    });
  }, []);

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

  if (!isLoaded) {
    return (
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

  console.log('LitComponentRenderer: Rendering children');
  return <div suppressHydrationWarning>{children}</div>;
}