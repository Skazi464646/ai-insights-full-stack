import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const SnapshotSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  messages: z.array(z.object({
    id: z.string(),
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string(),
    timestamp: z.string(),
    modelId: z.string().optional(),
    metadata: z.object({
      tokens: z.number().optional(),
      latencyMs: z.number().optional(),
      cost: z.number().optional(),
    }).optional(),
  })),
  models: z.array(z.string()),
  params: z.object({
    temperature: z.number(),
    maxTokens: z.number(),
    topP: z.number(),
    seed: z.number().optional(),
  }),
});

// In-memory storage for development (replace with database in production)
let snapshots: any[] = [];
let nextId = 1;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = SnapshotSchema.parse(body);
    
    // Calculate analytics
    const assistantMessages = validatedData.messages.filter(m => m.role === 'assistant');
    const totalTokens = assistantMessages.reduce((sum, m) => sum + (m.metadata?.tokens || 0), 0);
    const totalCost = assistantMessages.reduce((sum, m) => sum + (m.metadata?.cost || 0), 0);
    const avgLatency = assistantMessages.length > 0 
      ? assistantMessages.reduce((sum, m) => sum + (m.metadata?.latencyMs || 0), 0) / assistantMessages.length
      : 0;
    
    const snapshot = {
      id: nextId++,
      ...validatedData,
      createdAt: new Date().toISOString(),
      analytics: {
        totalTokens,
        totalCost,
        avgLatency,
        responseCount: assistantMessages.length,
      },
    };
    
    snapshots.push(snapshot);
    
    return NextResponse.json({ 
      success: true, 
      snapshot: {
        id: snapshot.id,
        title: snapshot.title,
        createdAt: snapshot.createdAt,
        analytics: snapshot.analytics,
      }
    });
  } catch (error) {
    console.error('Snapshot creation error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid snapshot data', details: error },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create snapshot' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    // Return snapshots with summary data (not full messages)
    const snapshotSummaries = snapshots
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map(snapshot => ({
        id: snapshot.id,
        title: snapshot.title,
        description: snapshot.description,
        createdAt: snapshot.createdAt,
        messageCount: snapshot.messages.length,
        models: snapshot.models,
        analytics: snapshot.analytics,
      }));
    
    return NextResponse.json({ snapshots: snapshotSummaries });
  } catch (error) {
    console.error('Failed to fetch snapshots:', error);
    return NextResponse.json(
      { error: 'Failed to fetch snapshots' },
      { status: 500 }
    );
  }
}