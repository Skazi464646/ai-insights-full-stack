'use client';

import { useEffect, useState } from 'react';
import { Provider } from 'react-redux';
import Link from 'next/link';
import { store } from '@/store';
import { CreateMLCEngine, MLCEngine } from '@mlc-ai/web-llm';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface LocalModel {
  model_id: string;
  model_lib_url: string;
  vram_required_MB: number;
  low_resource_required?: boolean;
}

const AVAILABLE_MODELS: LocalModel[] = [
  {
    model_id: "Llama-3.2-3B-Instruct-q4f32_1-MLC",
    model_lib_url: "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models.json",
    vram_required_MB: 2048,
    low_resource_required: true
  },
  {
    model_id: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
    model_lib_url: "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models.json",
    vram_required_MB: 1024,
    low_resource_required: true
  },
  {
    model_id: "Phi-3.5-mini-instruct-q4f32_1-MLC",
    model_lib_url: "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models.json",
    vram_required_MB: 2048
  },
  {
    model_id: "gemma-2-2b-it-q4f32_1-MLC",
    model_lib_url: "https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models.json",
    vram_required_MB: 1536
  }
];

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

// Component to render message content with code blocks
const MessageContent = ({ content, isStreaming }: { content: string; isStreaming?: boolean }) => {
  const renderContent = () => {
    // Regex to match code blocks with optional language
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    // Regex to match inline code
    const inlineCodeRegex = /`([^`]+)`/g;
    
    const parts = [];
    let lastIndex = 0;
    let match;

    // Process code blocks first
    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const textBefore = content.slice(lastIndex, match.index);
        parts.push(
          <span key={`text-${lastIndex}`} className="whitespace-pre-wrap">
            {processInlineCode(textBefore)}
          </span>
        );
      }

      // Add code block
      const language = match[1] || 'text';
      const code = match[2].trim();
      parts.push(
        <div key={`code-${match.index}`} className="my-3">
          <div className="bg-gray-900 dark:bg-gray-800 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-gray-800 dark:bg-gray-700 border-b border-gray-700">
              <span className="text-xs text-gray-300 font-mono">{language}</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-xs text-gray-300 hover:text-white"
                onClick={() => navigator.clipboard.writeText(code)}
              >
                Copy
              </Button>
            </div>
            <pre className="p-4 overflow-x-auto">
              <code className="text-sm text-gray-100 font-mono leading-relaxed">
                {code}
              </code>
            </pre>
          </div>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      const remainingText = content.slice(lastIndex);
      parts.push(
        <span key={`text-${lastIndex}`} className="whitespace-pre-wrap">
          {processInlineCode(remainingText)}
        </span>
      );
    }

    return parts.length > 0 ? parts : <span className="whitespace-pre-wrap">{processInlineCode(content)}</span>;
  };

  // Process inline code in text
  const processInlineCode = (text: string) => {
    const inlineCodeRegex = /`([^`]+)`/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = inlineCodeRegex.exec(text)) !== null) {
      // Add text before inline code
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      // Add inline code
      parts.push(
        <code key={`inline-${match.index}`} className="bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-sm font-mono">
          {match[1]}
        </code>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <div className="text-sm leading-relaxed">
      {renderContent()}
      {isStreaming && (
        <span className="inline-block w-2 h-4 bg-current opacity-75 animate-pulse ml-1" />
      )}
    </div>
  );
};

function LocalModelsContent() {
  const [engine, setEngine] = useState<MLCEngine | null>(null);
  const [loadingStates, setLoadingStates] = useState<Record<string, { isLoading: boolean; progress: string; percentage: number }>>({});
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const initializeModel = async (modelId: string) => {
    // Initialize loading state for this model
    setLoadingStates(prev => ({
      ...prev,
      [modelId]: { isLoading: true, progress: 'Initializing engine...', percentage: 0 }
    }));
    
    try {
      const engineInstance = await CreateMLCEngine(modelId, {
        initProgressCallback: (progress) => {
          const progressText = progress.text || 'Loading...';
          let percentage = 0;
          
          // Extract percentage from progress text if available
          const percentMatch = progressText.match(/(\d+)%/);
          if (percentMatch) {
            percentage = parseInt(percentMatch[1]);
          } else {
            // Estimate progress based on text
            if (progressText.includes('Initializing')) percentage = 5;
            else if (progressText.includes('Loading')) percentage = 30;
            else if (progressText.includes('Downloading')) percentage = 60;
            else if (progressText.includes('Processing')) percentage = 85;
          }
          
          setLoadingStates(prev => ({
            ...prev,
            [modelId]: { isLoading: true, progress: progressText, percentage }
          }));
        }
      });
      
      setEngine(engineInstance);
      setSelectedModel(modelId);
      
      // Set completion state
      setLoadingStates(prev => ({
        ...prev,
        [modelId]: { isLoading: false, progress: 'Model loaded successfully!', percentage: 100 }
      }));
    } catch (error) {
      console.error('Failed to initialize model:', error);
      setLoadingStates(prev => ({
        ...prev,
        [modelId]: { isLoading: false, progress: 'Failed to load model. Please try again.', percentage: 0 }
      }));
    }
  };

  const generateResponse = async () => {
    if (!engine || !currentInput.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: currentInput.trim(),
      timestamp: new Date(),
    };

    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };

    // Add user message and prepare assistant message
    setMessages(prev => [...prev, userMessage, assistantMessage]);
    setCurrentInput('');
    setIsGenerating(true);

    try {
      // Build conversation history
      const conversationMessages = messages
        .concat([userMessage])
        .map(msg => ({ role: msg.role, content: msg.content }));

      const chunks = await engine.chat.completions.create({
        messages: conversationMessages,
        stream: true,
      });

      for await (const chunk of chunks) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          setMessages(prev => prev.map(msg => 
            msg.id === assistantMessage.id 
              ? { ...msg, content: msg.content + delta }
              : msg
          ));
        }
      }

      // Mark streaming as complete
      setMessages(prev => prev.map(msg => 
        msg.id === assistantMessage.id 
          ? { ...msg, isStreaming: false }
          : msg
      ));
    } catch (error) {
      console.error('Failed to generate response:', error);
      setMessages(prev => prev.map(msg => 
        msg.id === assistantMessage.id 
          ? { ...msg, content: 'Failed to generate response. Please try again.', isStreaming: false }
          : msg
      ));
    } finally {
      setIsGenerating(false);
    }
  };

  const resetModel = () => {
    if (engine) {
      engine.unload();
      setEngine(null);
      setSelectedModel('');
      setMessages([]);
      setCurrentInput('');
      setLoadingStates({});
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      generateResponse();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <h1 className="text-2xl font-bold text-foreground">Local AI Models</h1>
              <nav className="flex items-center gap-4">
                <Link 
                  href="/dashboard"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Remote Models
                </Link>
                <Link 
                  href="/local"
                  className="text-sm font-medium text-primary hover:text-primary/80 border-b-2 border-primary"
                >
                  Local Models
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              {engine && (
                <Button
                  onClick={resetModel}
                  variant="destructive"
                  size="sm"
                >
                  Reset Model
                </Button>
              )}
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Run AI models directly in your browser using WebLLM. Models run entirely locally - no data is sent to servers.
          </p>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Model Selection Sidebar */}
          <div className="col-span-12 lg:col-span-4">
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4">Available Models</h2>
              
              {!engine ? (
                <div className="space-y-3">
                  {AVAILABLE_MODELS.map((model) => {
                    const loadingState = loadingStates[model.model_id];
                    const isModelLoading = loadingState?.isLoading || false;
                    
                    return (
                      <div key={model.model_id} className="border rounded-lg overflow-hidden relative">
                        {/* Progress Background */}
                        {isModelLoading && (
                          <div className="absolute inset-0 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
                            <div 
                              className="h-full bg-gradient-to-r from-green-200 to-emerald-300 dark:from-green-800 to-emerald-700 transition-all duration-500 ease-out"
                              style={{ width: `${loadingState?.percentage || 0}%` }}
                            />
                          </div>
                        )}
                        
                        {/* Content */}
                        <div className="relative z-10 p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-medium text-sm">{model.model_id.split('-')[0]} {model.model_id.includes('3B') ? '3B' : model.model_id.includes('1B') ? '1B' : '2B'}</h3>
                              <p className="text-xs text-muted-foreground mt-1">
                                VRAM: {model.vram_required_MB}MB
                                {model.low_resource_required && ' • Low Resource'}
                              </p>
                              
                              {/* Progress Text */}
                              {isModelLoading && (
                                <div className="mt-2 flex items-center gap-2">
                                  <div className="animate-spin w-3 h-3 border border-green-500 border-t-transparent rounded-full"></div>
                                  <p className="text-xs text-green-700 dark:text-green-400 font-medium">
                                    {loadingState?.progress}
                                  </p>
                                  <span className="text-xs text-green-600 dark:text-green-500 font-mono">
                                    {loadingState?.percentage}%
                                  </span>
                                </div>
                              )}
                            </div>
                            <Button
                              onClick={() => initializeModel(model.model_id)}
                              disabled={isModelLoading || Object.values(loadingStates).some(state => state.isLoading)}
                              size="sm"
                              variant="outline"
                              className={isModelLoading ? 'border-green-400 text-green-700 dark:text-green-400' : ''}
                            >
                              {isModelLoading ? 'Loading...' : 'Load'}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <h3 className="font-medium text-green-800 dark:text-green-200">
                      Model Loaded
                    </h3>
                    <p className="text-sm text-green-600 dark:text-green-300 mt-1">
                      {selectedModel.split('-')[0]} is ready for inference
                    </p>
                  </div>
                </div>
              )}

            </Card>
          </div>

          {/* Chat Interface */}
          <div className="col-span-12 lg:col-span-8">
            <div className="flex flex-col h-[calc(100vh-200px)]">
              {/* Chat Header */}
              <div className="border-b border-border bg-card px-6 py-4 rounded-t-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 flex items-center justify-center">
                      <span className="text-white text-sm font-medium">🤖</span>
                    </div>
                    <div>
                      <h2 className="font-semibold text-foreground">
                        {selectedModel ? selectedModel.split('-')[0] : 'Local AI Model'}
                      </h2>
                      <p className="text-xs text-muted-foreground">Running locally in your browser</p>
                    </div>
                  </div>
                  {messages.length > 0 && (
                    <Button
                      onClick={clearChat}
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground"
                    >
                      Clear Chat
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto bg-card">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-8">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 flex items-center justify-center mb-4">
                      <span className="text-2xl">💬</span>
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-2">
                      {engine ? 'Start a conversation' : 'Load a model to begin'}
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-md">
                      {engine 
                        ? 'Ask me anything! I\'m running entirely in your browser.'
                        : 'Select and load a model from the sidebar to start chatting.'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 p-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {message.role === 'assistant' && (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-green-400 to-emerald-500 flex items-center justify-center flex-shrink-0 mt-1">
                            <span className="text-white text-xs font-medium">🤖</span>
                          </div>
                        )}
                        
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                            message.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted/50 text-foreground border'
                          }`}
                        >
                          {message.role === 'user' ? (
                            <div className="text-sm leading-relaxed whitespace-pre-wrap">
                              {message.content}
                            </div>
                          ) : (
                            <MessageContent 
                              content={message.content} 
                              isStreaming={message.isStreaming} 
                            />
                          )}
                          <div className="text-xs opacity-70 mt-2">
                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>

                        {message.role === 'user' && (
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-1">
                            <span className="text-primary-foreground text-xs font-medium">👤</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div className="border-t border-border bg-card p-4 rounded-b-lg">
                <div className="flex gap-3 items-end">
                  <div className="flex-1">
                    <Textarea
                      value={currentInput}
                      onChange={(e) => setCurrentInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={engine ? "Message your local AI model..." : "Load a model to start chatting"}
                      className="min-h-[52px] max-h-32 resize-none border-border/50 focus:border-primary transition-colors"
                      disabled={!engine || isGenerating}
                    />
                  </div>
                  <Button
                    onClick={generateResponse}
                    disabled={!engine || !currentInput.trim() || isGenerating}
                    size="sm"
                    className="px-6 h-[52px] bg-primary hover:bg-primary/90"
                  >
                    {isGenerating ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin w-4 h-4 border border-current border-t-transparent rounded-full" />
                        <span>Sending</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span>Send</span>
                        <span className="text-xs opacity-70">⏎</span>
                      </div>
                    )}
                  </Button>
                </div>
                {engine && (
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Press Enter to send • Running locally with {selectedModel?.split('-')[0]} • No data leaves your device
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LocalModelsPage() {
  return (
    <Provider store={store}>
      <LocalModelsContent />
    </Provider>
  );
}