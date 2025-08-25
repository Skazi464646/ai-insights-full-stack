'use client';

import dynamic from 'next/dynamic';
import { ComponentType } from 'react';

// Create a dynamic component that loads Lit components on client-side only
const LitComponentLoader: ComponentType<{ children: React.ReactNode }> = dynamic(
  () => import('./LitComponentRenderer'),
  { 
    ssr: false,
    loading: () => (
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
    )
  }
);

interface DynamicLitWrapperProps {
  children: React.ReactNode;
}

export function DynamicLitWrapper({ children }: DynamicLitWrapperProps) {
  return <LitComponentLoader>{children}</LitComponentLoader>;
}