import { NextRequest, NextResponse } from 'next/server';

// This would normally come from database
declare global {
  var snapshots: any[] | undefined;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid snapshot ID' },
        { status: 400 }
      );
    }
    
    // Get snapshots from global (in production, this would be a database query)
    const snapshots = globalThis.snapshots || [];
    const snapshot = snapshots.find(s => s.id === id);
    
    if (!snapshot) {
      return NextResponse.json(
        { error: 'Snapshot not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ snapshot });
  } catch (error) {
    console.error('Failed to fetch snapshot:', error);
    return NextResponse.json(
      { error: 'Failed to fetch snapshot' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid snapshot ID' },
        { status: 400 }
      );
    }
    
    // Get snapshots from global
    const snapshots = globalThis.snapshots || [];
    const index = snapshots.findIndex(s => s.id === id);
    
    if (index === -1) {
      return NextResponse.json(
        { error: 'Snapshot not found' },
        { status: 404 }
      );
    }
    
    snapshots.splice(index, 1);
    globalThis.snapshots = snapshots;
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete snapshot:', error);
    return NextResponse.json(
      { error: 'Failed to delete snapshot' },
      { status: 500 }
    );
  }
}