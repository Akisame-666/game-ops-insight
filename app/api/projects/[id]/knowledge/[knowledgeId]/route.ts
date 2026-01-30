
import { NextRequest, NextResponse } from 'next/server';
import { deleteKnowledge } from '@/lib/storage';

interface RouteParams {
    params: Promise<{ id: string; knowledgeId: string }>;
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
    const { id, knowledgeId } = await params;

    try {
        const success = deleteKnowledge(id, knowledgeId);
        if (success) {
            return NextResponse.json({ success: true });
        } else {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 });
        }
    } catch (e) {
        return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
    }
}
