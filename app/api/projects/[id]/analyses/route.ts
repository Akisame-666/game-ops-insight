import { NextResponse } from 'next/server';
import { getAnalysesByProject } from '@/lib/storage';
import { AnalysisType } from '@/types';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const resolvedParams = await params;
        const projectId = resolvedParams.id;
        const { searchParams } = new URL(request.url);
        const type = searchParams.get('type') as AnalysisType | undefined;

        const analyses = getAnalysesByProject(projectId, type);

        return NextResponse.json(analyses);
    } catch (error) {
        console.error('Error fetching analyses:', error);
        return NextResponse.json({ error: 'Failed to fetch analyses' }, { status: 500 });
    }
}
