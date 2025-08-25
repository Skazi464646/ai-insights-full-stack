'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Send, Settings } from 'lucide-react';

interface PromptEditorProps {
  models: string[];
  params: Record<string, any>;
  onSubmit: (data: {
    prompt: string;
    systemPrompt: string;
    models: string[];
    params: Record<string, any>;
  }) => void;
  disabled?: boolean;
}

export function PromptEditor({ models, params, onSubmit, disabled = false }: PromptEditorProps) {
  const [prompt, setPrompt] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('You are a helpful AI assistant.Who has a lot of knowledge about various topics and can provide detailed and accurate information.');
  const [activeTab, setActiveTab] = useState('prompt');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || models.length === 0) return;

    onSubmit({
      prompt: prompt.trim(),
      systemPrompt: systemPrompt.trim(),
      models,
      params,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          Prompt Editor
          <Settings className="w-4 h-4 text-muted-foreground" />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="prompt">User Prompt</TabsTrigger>
            <TabsTrigger value="system">System Prompt</TabsTrigger>
          </TabsList>
          
          <TabsContent value="prompt" className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="user-prompt" className="text-sm font-medium">
                Enter your prompt:
              </label>
              <Textarea
                id="user-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything... (Ctrl/Cmd + Enter to submit)"
                className="min-h-[120px] resize-none"
                disabled={disabled}
              />
            </div>
          </TabsContent>
          
          <TabsContent value="system" className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="system-prompt" className="text-sm font-medium">
                System prompt:
              </label>
              <Textarea
                id="system-prompt"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Define the AI's behavior and role..."
                className="min-h-[120px] resize-none"
                disabled={disabled}
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-between items-center mt-4 pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {models.length === 0 ? (
              'Select models to get started'
            ) : (
              `${models.length} model${models.length > 1 ? 's' : ''} selected`
            )}
          </div>
          
          <Button 
            onClick={handleSubmit}
            disabled={disabled || !prompt.trim() || models.length === 0}
            className="gap-2"
          >
            <Send className="w-4 h-4" />
            Send to {models.length} model{models.length > 1 ? 's' : ''}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}