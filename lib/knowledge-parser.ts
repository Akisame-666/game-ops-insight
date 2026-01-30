import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import * as cheerio from 'cheerio';

export async function parseDocx(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
}

export function parseExcel(buffer: Buffer): string {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_csv(sheet);
}

// Optional server-side scraper if needed, but we use Proxy API now.
// Keeping it for potential background tasks or fallback.
export async function scrapeUrl(url: string): Promise<{ title: string; content: string }> {
    const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GameOpsInsight/1.0)' }
    });
    if (!res.ok) throw new Error('Failed to fetch URL');
    const html = await res.text();
    const $ = cheerio.load(html);

    // Minimal cleanup
    $('script').remove();
    $('style').remove();

    const title = $('title').text().trim();
    const content = $('body').text().replace(/\s+/g, ' ').trim().substring(0, 20000);

    return { title, content };
}
