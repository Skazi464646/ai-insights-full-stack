export interface AIModel {
  id: string;
  name: string;
  provider: 'openai' | 'cohere' | 'huggingface';
  type: 'chat' | 'completion' | 'embedding';
}

export interface ModelParams {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  seed?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  modelId?: string;
  metadata?: {
    tokens?: number;
    latencyMs?: number;
    cost?: number;
  };
}

export interface StreamChunk {
  model: string;
  token: string;
  tps: number;
  cumulativeTokens: number;
  elapsedMs: number;
  finishReason?: string;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  conversations: Conversation[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  models: AIModel[];
  params: ModelParams;
  createdAt: Date;
  analytics?: {
    totalTokens: number;
    totalCost: number;
    avgLatency: number;
  };
}