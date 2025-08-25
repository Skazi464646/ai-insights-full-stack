import { Observable } from 'rxjs';

export interface StreamChunk {
  model: string;
  provider: string;
  token: string;
  tps: number;
  cumulativeTokens: number;
  elapsedMs: number;
  conversationId: string;
  finishReason?: string;
  final?: boolean;
  cost?: number;
  error?: string;
}

export interface StreamRequest {
  prompt: string;
  systemPrompt?: string;
  model: string;
  params: {
    temperature: number;
    maxTokens: number;
    topP: number;
    seed?: number;
  };
  conversationId: string;
}

export interface AiProvider {
  readonly name: string;
  readonly supportedModels: string[];
  
  streamCompletion(request: StreamRequest): Observable<StreamChunk>;
  isModelSupported(model: string): boolean;
}