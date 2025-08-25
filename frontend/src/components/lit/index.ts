// Import components to register them (only on client side)
import './prompt-editor';
import './model-response-card';

// Export types for TypeScript
export type { PromptSubmitEvent } from './prompt-editor';
export type { ModelMetrics } from './model-response-card';

// Client-side registration component
export { default as LitComponentInit } from './LitComponentInit';