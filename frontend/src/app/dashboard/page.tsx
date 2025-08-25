'use client';

import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import Link from 'next/link';
import { store } from '@/store';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { useStreamingChat } from '@/hooks/useStreamingChat';
import { clearMessages, addMessage } from '@/store/slices/chatSlice';
import { ModelSwitcher } from '@/components/ui/ModelSwitcher';
import { HistoryPanel } from '@/components/ui/HistoryPanel';
import { TokensChart, LatencyChart } from '@/components/charts';
import { PromptEditor } from '@/components/ui/PromptEditor';
import { ModelResponseCard } from '@/components/ui/ModelResponseCard';
import { ChatMessage } from '@/types';

function DashboardContent() {
  const dispatch = useAppDispatch();
  const { messages, isLoading } = useAppSelector(state => state.chat);
  const { selectedModels, modelParams } = useAppSelector(state => state.models);
  const { startStream, stopStream } = useStreamingChat();

  const [streamingContent, setStreamingContent] = useState<Record<string, {
    content: string;
    isStreaming: boolean;
    metrics: any;
    error?: boolean;
    errorMessage?: string;
  }>>({});

  // Get current streams from Redux
  const currentStreams = useAppSelector(state => state.chat.currentStreams);

  // Update streaming content when Redux state changes
  useEffect(() => {
    Object.entries(currentStreams).forEach(([streamKey, streamData]) => {
      // Extract model ID from stream key (format: "conversationId::modelId")
      const modelId = streamKey.split('::')[1];
      if (modelId && streamData) {
        setStreamingContent(prev => ({
          ...prev,
          [modelId]: {
            content: streamData.content,
            isStreaming: streamData.isStreaming,
            metrics: {
              tokens: streamData.tokens,
              latency: streamData.latency,
            }
          }
        }));
      }
    });
  }, [currentStreams]);

  const handlePromptSubmit = (data: {
    prompt: string;
    systemPrompt: string;
    models: string[];
    params: Record<string, any>;
  }) => {
    // Clear previous streaming content
    setStreamingContent({});
    
    // Initialize streaming state for each model
    data.models.forEach((modelId: string) => {
      setStreamingContent(prev => ({
        ...prev,
        [modelId]: {
          content: '',
          isStreaming: true,
          metrics: { tokens: 0, latency: 0 }
        }
      }));
    });
    
    // Transform params to match expected interface
    const streamRequest = {
      prompt: data.prompt,
      systemPrompt: data.systemPrompt,
      models: data.models,
      params: {
        temperature: data.params.temperature || 0.7,
        maxTokens: data.params.maxTokens || 1000,
        topP: data.params.topP || 1.0,
        seed: data.params.seed,
      }
    };
    
    startStream(streamRequest);
  };

  const handleSaveSnapshot = async () => {
    if (messages.length === 0) return;

    const title = prompt('Enter a title for this conversation:');
    if (!title) return;

    const description = prompt('Enter a description (optional):') || undefined;

    try {
      const response = await fetch('/api/snapshots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          description,
          messages: messages.map(msg => ({
            ...msg,
            timestamp: msg.timestamp.toISOString(),
          })),
          models: selectedModels,
          params: modelParams,
        }),
      });

      if (response.ok) {
        alert('Conversation saved successfully!');
      } else {
        alert('Failed to save conversation');
      }
    } catch (error) {
      console.error('Error saving snapshot:', error);
      alert('Failed to save conversation');
    }
  };

  const handleLoadSnapshot = (snapshot: any) => {
    // Clear current messages
    dispatch(clearMessages());
    
    // Load snapshot messages
    snapshot.messages.forEach((msg: any) => {
      const message: ChatMessage = {
        ...msg,
        timestamp: new Date(msg.timestamp),
      };
      dispatch(addMessage(message));
    });
  };

  const handleClearChat = () => {
    if (confirm('Are you sure you want to clear the current conversation?')) {
      dispatch(clearMessages());
      setStreamingContent({});
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <h1 className="text-2xl font-bold text-foreground">AI Insights Dashboard</h1>
              <nav className="flex items-center gap-4">
                <Link 
                  href="/dashboard"
                  className="text-sm font-medium text-primary hover:text-primary/80 border-b-2 border-primary"
                >
                  Remote Models
                </Link>
                <Link 
                  href="/local"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Local Models
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveSnapshot}
                disabled={messages.length === 0}
                className="px-4 py-2 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Save Snapshot
              </button>
              <button
                onClick={handleClearChat}
                disabled={messages.length === 0}
                className="px-4 py-2 text-sm bg-destructive text-destructive-foreground rounded-md hover:bg-destructive/80 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear Chat
              </button>
              {isLoading && (
                <button
                  onClick={stopStream}
                  className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/80"
                >
                  Stop
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Left Sidebar - Model Selection & History */}
          <div className="col-span-12 lg:col-span-3 space-y-6">
            <ModelSwitcher />
            <HistoryPanel onLoadSnapshot={handleLoadSnapshot} />
          </div>

          {/* Main Content Area */}
          <div className="col-span-12 lg:col-span-9 space-y-6">
            {/* Prompt Editor */}
            <PromptEditor 
              models={selectedModels}
              params={modelParams}
              onSubmit={handlePromptSubmit}
              disabled={isLoading}
            />

            {/* Response Cards */}
            {selectedModels.length > 0 && (
              <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(selectedModels.length, 2)}, 1fr)` }}>
                {selectedModels.map((modelId) => {
                  const streamData = streamingContent[modelId] || { content: '', isStreaming: false, metrics: { tokens: 0, latency: 0 } };
                  return (
                    <ModelResponseCard
                      key={modelId}
                      model={modelId}
                      provider={
                        modelId.includes('gpt') ? 'openai' :
                        modelId.includes('command') ? 'cohere' :
                        modelId.includes('mistral') ? 'huggingface' : 'unknown'
                      }
                      content={streamData.content}
                      isStreaming={streamData.isStreaming}
                      metrics={streamData.metrics}
                      error={streamData.error}
                      errorMessage={streamData.errorMessage}
                    />
                  );
                })}
              </div>
            )}

            {/* Analytics Charts */}
            {messages.length > 0 && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <TokensChart messages={messages} />
                <LatencyChart messages={messages} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Provider store={store}>
      <DashboardContent />
    </Provider>
  );
}