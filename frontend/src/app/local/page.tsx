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

function LocalModelsContent() {
  const [engine, setEngine] = useState<MLCEngine | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const initializeModel = async (modelId: string) => {
    setIsLoading(true);
    setLoadingProgress('Initializing engine...');
    
    try {
      const engineInstance = await CreateMLCEngine(modelId, {
        initProgressCallback: (progress) => {
          setLoadingProgress(progress.text || 'Loading...');
        }
      });
      
      setEngine(engineInstance);
      setSelectedModel(modelId);
      setLoadingProgress('Model loaded successfully!');
    } catch (error) {
      console.error('Failed to initialize model:', error);
      setLoadingProgress('Failed to load model. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateResponse = async () => {
    if (!engine || !prompt.trim()) return;

    setIsGenerating(true);
    setResponse('');

    try {
      const chunks = await engine.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        stream: true,
      });

      for await (const chunk of chunks) {
        const delta = chunk.choices[0]?.delta?.content;
        if (delta) {
          setResponse(prev => prev + delta);
        }
      }
    } catch (error) {
      console.error('Failed to generate response:', error);
      setResponse('Failed to generate response. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetModel = () => {
    if (engine) {
      engine.unload();
      setEngine(null);
      setSelectedModel('');
      setResponse('');
      setPrompt('');
      setLoadingProgress('');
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
                  {AVAILABLE_MODELS.map((model) => (
                    <div key={model.model_id} className="border rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-sm">{model.model_id.split('-')[0]} {model.model_id.includes('3B') ? '3B' : model.model_id.includes('1B') ? '1B' : '2B'}</h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            VRAM: {model.vram_required_MB}MB
                            {model.low_resource_required && ' • Low Resource'}
                          </p>
                        </div>
                        <Button
                          onClick={() => initializeModel(model.model_id)}
                          disabled={isLoading}
                          size="sm"
                          variant="outline"
                        >
                          Load
                        </Button>
                      </div>
                    </div>
                  ))}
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

              {loadingProgress && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    {loadingProgress}
                  </p>
                </div>
              )}
            </Card>
          </div>

          {/* Chat Interface */}
          <div className="col-span-12 lg:col-span-8">
            <div className="space-y-6">
              {/* Input Area */}
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-4">Chat with Local Model</h2>
                
                <div className="space-y-4">
                  <div>
                    <label htmlFor="prompt" className="text-sm font-medium mb-2 block">
                      Your Message
                    </label>
                    <Textarea
                      id="prompt"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Type your message here..."
                      className="min-h-[100px] resize-none"
                      disabled={!engine || isGenerating}
                    />
                  </div>
                  
                  <Button
                    onClick={generateResponse}
                    disabled={!engine || !prompt.trim() || isGenerating}
                    className="w-full"
                  >
                    {isGenerating ? 'Generating...' : 'Generate Response'}
                  </Button>
                </div>
              </Card>

              {/* Response Area */}
              {response && (
                <Card className="p-6">
                  <h2 className="text-lg font-semibold mb-4">Model Response</h2>
                  <div className="prose dark:prose-invert max-w-none">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {response}
                    </div>
                  </div>
                </Card>
              )}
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