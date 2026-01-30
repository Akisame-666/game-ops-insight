import { NextRequest, NextResponse } from 'next/server';
import { getProjectKnowledge, addKnowledge } from '@/lib/storage';
import { parseDocx, parseExcel, scrapeUrl } from '@/lib/knowledge-parser';
import fs from 'fs';
import path from 'path';

interface RouteParams {
    params: Promise<{ id: string }>;
}

const UPLOADS_DIR = path.join(process.cwd(), 'data', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export async function GET(req: NextRequest, { params }: RouteParams) {
    const { id } = await params;
    try {
        const knowledge = getProjectKnowledge(id);
        return NextResponse.json(knowledge);
    } catch (e) {
        return NextResponse.json({ error: 'Failed to fetch knowledge' }, { status: 500 });
    }
}

export async function POST(req: NextRequest, { params }: RouteParams) {
    const { id } = await params;
    try {
        const formData = await req.formData();
        const type = formData.get('type') as string;
        const category = formData.get('category') as string || 'other';
        const tags = (formData.get('tags') as string || '').split(',').map(t => t.trim()).filter(Boolean);

        let title = formData.get('title') as string;
        let content = formData.get('content') as string;
        let originalUrl = undefined;

        // 1. Handle Link Scraping
        if (type === 'link') {
            // Frontend now handles scraping via proxy and sends us the content/title.
            // We just need to ensure originalUrl is set.
            originalUrl = formData.get('originalUrl') as string || content; // content might be URL if legacy

            // If content is just a URL (legacy or failed scrape), we might want to try scraping here or just save it.
            // For now, valid content from frontend > scrapeUrl fallback.

            if (!content || content === originalUrl) {
                try {
                    const scraped = await scrapeUrl(originalUrl);
                    title = title || scraped.title;
                    content = scraped.content;
                } catch (e) {
                    // Fallback: Just save the URL as content
                    content = originalUrl;
                }
            }
        }

        // 2. Handle File Upload
        else if (type === 'file') {
            const file = formData.get('file') as File;
            if (!file) return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });

            title = title || file.name;
            originalUrl = file.name; // Store filename as source

            const buffer = Buffer.from(await file.arrayBuffer());

            if (file.name.endsWith('.docx')) {
                content = await parseDocx(buffer);
            } else if (file.name.endsWith('.xlsx')) {
                content = parseExcel(buffer);
            } else if (file.name.endsWith('.md') || file.name.endsWith('.txt')) {
                content = buffer.toString('utf-8');
            } else {
                return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
            }
        }

        // 3. Handle Image (Phase 3 mostly, but basic support)
        else if (type === 'image') {
            const file = formData.get('file') as File;
            if (file) {
                title = title || file.name;

                // === NEW: Persist Image File ===
                const buffer = Buffer.from(await file.arrayBuffer());
                const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
                const savePath = path.join(UPLOADS_DIR, safeName);
                fs.writeFileSync(savePath, buffer);

                originalUrl = savePath; // Store absolute path for local analysis
                content = `[Image File: ${file.name}] (等待分析...)`;
            }
        }

        // Validate final content
        if (!title || !content) {
            return NextResponse.json({ error: 'Missing title or content' }, { status: 400 });
        }

        const newItem = addKnowledge(id, {
            type: type as any,
            title,
            content,
            category: category as any,
            tags,
            originalUrl
        });

        return NextResponse.json(newItem);
    } catch (e) {
        console.error(e);
        return NextResponse.json({ error: 'Failed to add knowledge' }, { status: 500 });
    }
}
