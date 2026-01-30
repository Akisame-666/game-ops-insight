
import { NextRequest, NextResponse } from 'next/server';
import { getProjectKnowledge, updateKnowledge } from '@/lib/storage';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';

interface RouteParams {
    params: Promise<{ id: string }>;
}

export const maxDuration = 120; // Allow longer duration for batch processing

export async function POST(req: NextRequest, { params }: RouteParams) {
    const { id } = await params;

    try {
        const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!apiKey) {
            return NextResponse.json({ error: 'API Key not configured' }, { status: 500 });
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' }); // Use Vision Capable Model

        // 1. Get all knowledge items
        const knowledge = getProjectKnowledge(id);

        // 2. Filter for images that need analysis
        const imageItems = knowledge.filter(item =>
            item.type === 'image' &&
            item.originalUrl && // Must have a filepath
            !item.content.includes('[Visual Description]') // Process if not yet analyzed
        );

        if (imageItems.length === 0) {
            return NextResponse.json({ message: 'No images pending analysis', processed: 0 });
        }

        let processedCount = 0;
        const errors = [];

        // 3. Process each image (Sequential to avoid rate limits)
        for (const item of imageItems) {
            try {
                const filePath = item.originalUrl!;

                // Check if file exists
                if (!fs.existsSync(filePath)) {
                    errors.push({ id: item.id, error: 'File not found on disk' });
                    continue;
                }

                // Read file
                const buffer = fs.readFileSync(filePath);
                const base64Data = buffer.toString('base64');

                // Determine mimeType (simple assumption based on extension or default to jpeg)
                const ext = filePath.split('.').pop()?.toLowerCase();
                const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';

                // Prompt
                const prompt = "请详细描述这张图片的内容。重点关注：画面主体（角色/场景）、美术风格（配色/光影）、核心元素（如持有武器/UI布局）。描述要精炼且高密度，用于后续让AI理解这张图片。";

                // Generate
                const result = await model.generateContent([
                    { inlineData: { data: base64Data, mimeType } },
                    { text: prompt }
                ]);
                const responseText = result.response.text();

                // Update Knowledge Item
                updateKnowledge(id, item.id, {
                    content: `[Visual Description]: ${responseText}\n\n(Source: ${item.title})`
                });

                processedCount++;

                // Rate Limit Protection: Wait 5 seconds between requests (Free Tier Limit ~15 RPM)
                await new Promise(resolve => setTimeout(resolve, 5000));

            } catch (err: any) {
                console.error(`Failed to analyze image ${item.id}`, err);
                errors.push({ id: item.id, error: err.message });
            }
        }

        return NextResponse.json({
            message: 'Batch analysis complete',
            processed: processedCount,
            totalFound: imageItems.length,
            errors
        });

    } catch (e: any) {
        console.error('Batch analysis failed', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
