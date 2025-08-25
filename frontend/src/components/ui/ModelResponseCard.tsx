'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Bot, 
  Clock, 
  Hash, 
  DollarSign, 
  Copy, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModelResponseCardProps {
  model: string;
  provider: 'openai' | 'cohere' | 'huggingface' | 'unknown';
  content: string;
  isStreaming: boolean;
  metrics: {
    tokens: number;
    latency: number;
    cost?: number;
  };
  error?: boolean;
  errorMessage?: string;
}

const providerColors = {
  openai: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  cohere: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  huggingface: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  unknown: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200',
};

const providerNames = {
  openai: 'OpenAI',
  cohere: 'Cohere',
  huggingface: 'Hugging Face',
  unknown: 'Unknown',
};

export function ModelResponseCard({
  model,
  provider,
  content,
  isStreaming,
  metrics,
  error = false,
  errorMessage,
}: ModelResponseCardProps) {
  const [copied, setCopied] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  
  // Auto-scroll to bottom when content updates
  useEffect(() => {
    if (contentRef.current && isStreaming) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [content, isStreaming]);

  const handleCopy = async () => {
    if (!content) return;
    
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const formatLatency = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatCost = (cost: number) => {
    if (cost < 0.01) return `$${(cost * 1000).toFixed(2)}m`;
    return `$${cost.toFixed(4)}`;
  };

  return (
    <Card className={cn(
      "h-full flex flex-col transition-all duration-200",
      error && "border-destructive",
      isStreaming && "border-primary/50"
    )}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4" />
            <span className="font-mono text-sm">{model}</span>
            <Badge 
              variant="secondary" 
              className={cn("text-xs", providerColors[provider])}
            >
              {providerNames[provider]}
            </Badge>
          </div>
          
          {isStreaming && (
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col space-y-3">
        {/* Response Content */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Response</span>
            {content && !isStreaming && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-6 px-2 text-xs"
              >
                <Copy className="w-3 h-3 mr-1" />
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            )}
          </div>
          
          <div 
            ref={contentRef}
            className={cn(
              "flex-1 p-3 rounded-md border bg-muted/30 overflow-y-auto text-sm",
              "min-h-[200px] max-h-[400px]",
              error && "border-destructive/50 bg-destructive/5"
            )}
          >
            {error ? (
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="w-4 h-4" />
                <span>{errorMessage || 'An error occurred'}</span>
              </div>
            ) : content ? (
              <pre className="whitespace-pre-wrap font-sans break-words">
                {content}
                {isStreaming && (
                  <span className="inline-block w-2 h-4 bg-current ml-1 animate-pulse" />
                )}
              </pre>
            ) : isStreaming ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating response...</span>
              </div>
            ) : (
              <span className="text-muted-foreground">No response yet</span>
            )}
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Hash className="w-3 h-3" />
            <span>{metrics.tokens} tokens</span>
          </div>
          
          <div className="flex items-center gap-1 text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{formatLatency(metrics.latency)}</span>
          </div>
          
          {metrics.cost !== undefined && (
            <div className="flex items-center gap-1 text-muted-foreground">
              <DollarSign className="w-3 h-3" />
              <span>{formatCost(metrics.cost)}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}