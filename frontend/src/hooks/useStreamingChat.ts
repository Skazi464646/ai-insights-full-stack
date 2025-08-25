import { useCallback, useRef } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { updateStreamChunk, finalizeStream, addMessage, setLoading } from '@/store/slices/chatSlice';
import { ChatMessage, StreamChunk } from '@/types';

export interface StreamRequest {
  prompt: string;
  systemPrompt?: string;
  models: string[];
  params: {
    temperature: number;
    maxTokens: number;
    topP: number;
    seed?: number;
  };
}

interface StreamResponse extends StreamChunk {
  provider: string;
  conversationId: string;
  finishReason?: string;
  final?: boolean;
  cost?: number;
  error?: string;
}

export function useStreamingChat() {
  const dispatch = useAppDispatch();
  const eventSourceRef = useRef<EventSource | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(async (request: StreamRequest) => {
    // Clean up any existing stream
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    dispatch(setLoading(true));

    // Add user message first
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: request.prompt,
      timestamp: new Date(),
    };
    dispatch(addMessage(userMessage));

    try {
      // Start the stream request
      const response = await fetch('/api/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const streamResponses: Record<string, string> = {};

      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                dispatch(setLoading(false));
                return;
              }
              
              try {
                const parsed: StreamResponse = JSON.parse(data);
                
                if (parsed.error) {
                  console.error('Stream error:', parsed.error);
                  continue;
                }
                
                const { model, conversationId, finishReason, final, cost, ...chunkData } = parsed;
                
                // Update the streaming content
                if (!streamResponses[model]) {
                  streamResponses[model] = '';
                }
                
                if (parsed.token) {
                  streamResponses[model] += parsed.token;
                }
                
                // Dispatch stream update
                dispatch(updateStreamChunk({
                  ...chunkData,
                  model,
                  conversationId,
                }));
                
                // If this is the final chunk for this model, create the message
                if (final || finishReason === 'stop') {
                  const assistantMessage: ChatMessage = {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: streamResponses[model],
                    timestamp: (new Date()),
                    modelId: model,
                    metadata: {
                      tokens: parsed.cumulativeTokens,
                      latencyMs: parsed.elapsedMs,
                      cost: cost,
                    },
                  };
                  
                  dispatch(finalizeStream({
                    conversationId,
                    model,
                    message: assistantMessage,
                  }));
                }
              } catch (parseError) {
                console.error('Failed to parse stream data:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
      
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log('Stream aborted');
      } else {
        console.error('Stream error:', error);
        dispatch(setLoading(false));
        
        // Add error message
        const errorMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'Sorry, there was an error processing your request. Please try again.',
          timestamp: new Date(),
        };
        dispatch(addMessage(errorMessage));
      }
    }
  }, [dispatch]);

  const stopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    dispatch(setLoading(false));
  }, [dispatch]);

  return {
    startStream,
    stopStream,
  };
}