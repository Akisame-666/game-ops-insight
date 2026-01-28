
import { NextResponse } from 'next/server';
import { deleteAnalysis } from '@/lib/storage';

export async function DELETE(
    request: Request,
    props: { params: Promise<{ id: string; analysisId: string }> } // Updated to match Next.js 15+ async params
) {
    const params = await props.params;
    const { id, analysisId } = params;

    if (!analysisId) {
        return NextResponse.json({ error: 'Missing analysis ID' }, { status: 400 });
    }

    const success = deleteAnalysis(analysisId);

    if (success) {
        return NextResponse.json({ success: true });
    } else {
        return NextResponse.json({ error: 'Analysis not found' }, { status: 404 });
    }
}
