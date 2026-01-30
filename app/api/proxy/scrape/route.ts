import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(req: NextRequest) {
    try {
        const { url } = await req.json();
        if (!url) return NextResponse.json({ error: 'URL required' }, { status: 400 });

        const res = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; GameOpsInsight/1.0; +http://www.google.com/bot.html)'
            }
        });

        if (!res.ok) throw new Error('Failed to fetch URL');

        const html = await res.text();
        const $ = cheerio.load(html);

        // Remove junk
        $('script').remove();
        $('style').remove();
        $('nav').remove();
        $('footer').remove();
        $('header').remove();
        $('iframe').remove();
        $('.ads').remove();
        $('[role="banner"]').remove();
        $('[role="navigation"]').remove();

        const title = $('title').text().trim() || url;

        // Try to find main content
        let content = '';
        const mainSelectors = ['main', 'article', '#content', '#main', '.main-content', '.mw-parser-output', '#mw-content-text'];
        let found = false;

        for (const sel of mainSelectors) {
            if ($(sel).length > 0) {
                content = $(sel).text();
                found = true;
                break;
            }
        }

        if (!found) {
            content = $('body').text();
        }

        // Clean up whitespace
        content = content.replace(/\s+/g, ' ').trim();

        // Limit context size to avoid exploding token limits primarily
        if (content.length > 50000) content = content.substring(0, 50000);

        return NextResponse.json({ title, content });
    } catch (e: any) {
        console.error('Scrape error', e);
        return NextResponse.json({ error: e.message || 'Scrape failed' }, { status: 500 });
    }
}
