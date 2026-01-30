import { NextResponse } from 'next/server';
import { getProjects, createProject } from '@/lib/storage';

export async function GET() {
    const projects = getProjects();
    return NextResponse.json(projects);
}

export async function POST(request: Request) {
    try {
        const { name } = await request.json();
        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 });
        }
        const newProject = createProject(name);
        return NextResponse.json(newProject);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
    }
}
