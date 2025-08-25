'use client';

// This file ensures Lit components are registered on the client side
// Import all Lit components to register them
import './prompt-editor';
import './model-response-card';

// Export types for TypeScript
export type { PromptSubmitEvent } from './prompt-editor';
export type { ModelMetrics } from './model-response-card';