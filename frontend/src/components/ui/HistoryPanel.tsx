'use client';

import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ChatMessage } from '@/types';

interface SnapshotSummary {
  id: number;
  title: string;
  description?: string;
  createdAt: string;
  messageCount: number;
  models: string[];
  analytics: {
    totalTokens: number;
    totalCost: number;
    avgLatency: number;
    responseCount: number;
  };
}

interface FullSnapshot extends SnapshotSummary {
  messages: ChatMessage[];
  params: {
    temperature: number;
    maxTokens: number;
    topP: number;
    seed?: number;
  };
}

interface HistoryPanelProps {
  onLoadSnapshot?: (snapshot: FullSnapshot) => void;
  className?: string;
}

export function HistoryPanel({ onLoadSnapshot, className }: HistoryPanelProps) {
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<FullSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    fetchSnapshots();
  }, []);

  const fetchSnapshots = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/snapshots');
      const data = await response.json();
      setSnapshots(data.snapshots || []);
    } catch (error) {
      console.error('Failed to fetch snapshots:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSnapshotDetails = async (id: number) => {
    try {
      const response = await fetch(`/api/snapshots/${id}`);
      const data = await response.json();
      return data.snapshot;
    } catch (error) {
      console.error('Failed to fetch snapshot details:', error);
      return null;
    }
  };

  const handleViewSnapshot = async (snapshot: SnapshotSummary) => {
    const fullSnapshot = await fetchSnapshotDetails(snapshot.id);
    if (fullSnapshot) {
      setSelectedSnapshot(fullSnapshot);
      setIsDialogOpen(true);
    }
  };

  const handleLoadSnapshot = () => {
    if (selectedSnapshot && onLoadSnapshot) {
      onLoadSnapshot(selectedSnapshot);
      setIsDialogOpen(false);
    }
  };

  const handleDeleteSnapshot = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm('Are you sure you want to delete this snapshot?')) {
      return;
    }
    
    try {
      const response = await fetch(`/api/snapshots/${id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setSnapshots(snapshots.filter(s => s.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete snapshot:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  if (isLoading) {
    return (
      <div className={`bg-card border border-border rounded-lg p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-6 bg-muted rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`bg-card border border-border rounded-lg ${className}`}>
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Conversation History</h3>
            <button
              onClick={fetchSnapshots}
              className="text-sm text-primary hover:text-primary/80"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {snapshots.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-muted-foreground">No saved conversations yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Save a conversation to see it here
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-2">
              {snapshots.map((snapshot) => (
                <div
                  key={snapshot.id}
                  onClick={() => handleViewSnapshot(snapshot)}
                  className="p-3 rounded-lg border border-border hover:bg-accent cursor-pointer transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-foreground text-sm truncate">
                        {snapshot.title}
                      </h4>
                      {snapshot.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {snapshot.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>{formatDate(snapshot.createdAt)}</span>
                        <span>{snapshot.messageCount} messages</span>
                        <span>{snapshot.analytics.totalTokens} tokens</span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleDeleteSnapshot(snapshot.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive/80 text-xs p-1 transition-opacity"
                    >
                      Delete
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2">
                    {snapshot.models.map((model) => (
                      <span
                        key={model}
                        className="px-2 py-1 text-xs bg-secondary text-secondary-foreground rounded"
                      >
                        {model}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Snapshot Detail Dialog */}
      <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50" />
          <Dialog.Content className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl max-h-[80vh] bg-card border border-border rounded-lg p-6 z-50 overflow-hidden">
            {selectedSnapshot && (
              <>
                <Dialog.Title className="text-lg font-semibold text-foreground mb-4">
                  {selectedSnapshot.title}
                </Dialog.Title>
                
                <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                  {selectedSnapshot.description && (
                    <p className="text-sm text-muted-foreground">
                      {selectedSnapshot.description}
                    </p>
                  )}
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                    <div>
                      <div className="text-xs text-muted-foreground">Messages</div>
                      <div className="font-semibold">{selectedSnapshot.messageCount}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Tokens</div>
                      <div className="font-semibold">{selectedSnapshot.analytics.totalTokens}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Avg Latency</div>
                      <div className="font-semibold">{selectedSnapshot.analytics.avgLatency.toFixed(0)}ms</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Cost</div>
                      <div className="font-semibold">${selectedSnapshot.analytics.totalCost.toFixed(4)}</div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {selectedSnapshot.messages.map((message) => (
                      <div
                        key={message.id}
                        className={`p-3 rounded-lg ${
                          message.role === 'user' 
                            ? 'bg-primary/10 border border-primary/20' 
                            : 'bg-secondary'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-foreground capitalize">
                            {message.role} {message.modelId && `(${message.modelId})`}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="text-sm text-foreground whitespace-pre-wrap">
                          {message.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-6">
                  <Dialog.Close className="px-4 py-2 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80">
                    Close
                  </Dialog.Close>
                  
                  {onLoadSnapshot && (
                    <button
                      onClick={handleLoadSnapshot}
                      className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/80"
                    >
                      Load Conversation
                    </button>
                  )}
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}