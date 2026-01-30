import { google } from '@ai-sdk/google';
import { generateText } from 'ai';
import { NextResponse } from 'next/server';

export const maxDuration = 60;

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const projectId = formData.get('projectId') as string;
        const prompt = formData.get('prompt') as string;
        const gameName = formData.get('gameName') as string || '未知游戏';
        const file = formData.get('file') as File | null;

        const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: '未配置 API Key。请在 .env.local 中配置 GOOGLE_GENERATIVE_AI_API_KEY。' },
                { status: 500 }
            );
        }

        // Context Injection
        const { getProjectKnowledge } = await import('@/lib/storage');
        const knowledgeItems = getProjectKnowledge(projectId);

        let contextPrompt = '';
        if (knowledgeItems.length > 0) {
            contextPrompt = `\n\n**项目已知情报 (Project Context)**：\n请参考以下关于游戏《${gameName}》的已知资料进行分析：\n`;
            knowledgeItems.forEach((item) => {
                contextPrompt += `\n[资料: ${item.title}] (类型: ${item.category} - ${item.tags.join(', ')}):\n${item.content.substring(0, 2000)}\n`;
            });
            contextPrompt += `\n(情报引用结束)\n`;
        }

        const systemPrompt = `
你是一位资深游戏系统策划专家，精通《GameRes 游资网》等专业游戏分析文章的风格。
你的任务是对游戏《${gameName}》进行深度系统拆解。
${contextPrompt}

**引用规范**：
- 分析过程中如果引用了“项目已知情报”，请直接在括号中注明资料标题，例如：*(来源: wiki_hero)*。
- **禁止**使用 "资料1"、"资料2" 这种无意义的数字编号。

**核心指令**：
- 第一行必须输出报告标题，格式必须为：\`#Title: 标题内容\`。
- 标题内容要求：**自动总结本次分析的核心主题，20个字以内，不要包含书名号**。例如 "SLG数值框架拆解" 或 "混合变现模式分析"。
- 第二行开始正常输出报告正文（Markdown格式）。

请遵循以下报告结构，直接输出 Markdown 格式：
1. **序言&总结**：研究背景、游戏简介（包含数据）、文章总结。
2. **核心玩法**：核心循环、玩法特点。
3. **养成与收集**：基础养成、拓展养成、外观收集。
4. **商业化**：付费点分析。
5. **留存与转化设计**：体力设计、社交玩法、趣味玩法等。
6. **总结**：一段概括性总结。

**关键要求**：
- 必须包含一个 Mermaid.js 格式的**核心循环图 (Core Loop Diagram)**。
- Mermaid 代码块请使用 \`\`\`mermaid 包裹。
- **Mermaid 避坑指南**：节点标签中绝对禁止直接使用未转义的特殊字符（如括号、方括号、花括号）。**必须**使用双引号包裹标签文本，例如：id["核心玩法 (Combat)"]。
- 语言风格：专业、客观、深度。
- 如果用户提供了具体的关注点（Prompt）或**参考资料附件**，请结合附件内容进行深入分析。
- 所有输出必须为**中文**。
    `;

        // Prepare User Content
        const initialPrompt = prompt || `请对《${gameName}》进行全面的系统拆解分析。`;
        let userContent: any[] = [{ type: 'text', text: initialPrompt }];

        if (file) {
            const arrayBuffer = await file.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const mimeType = file.type;

            // Handle Text Files (Directly append to prompt context)
            if (mimeType.startsWith('text/') || mimeType.includes('json') || mimeType.includes('csv') || file.name.endsWith('.md') || file.name.endsWith('.txt')) {
                const textData = buffer.toString('utf-8');
                userContent[0].text += `\n\n=== 参考资料: ${file.name} ===\n${textData}\n=== 资料结束 ===\n请重点结合上述资料进行分析。`;
            }
            // Handle Images
            else if (mimeType.startsWith('image/')) {
                userContent.push({ type: 'image', image: buffer.toString('base64'), mimeType });
            }
            // Handle Binary Files (Video, PDF) supported by Google Provider
            else {
                userContent.push({ type: 'file', data: buffer.toString('base64'), mimeType });
            }
        }

        const { text } = await generateText({
            model: google('gemini-2.5-flash'), // Reverted to 2.5-flash
            system: systemPrompt,
            messages: [
                { role: 'user', content: userContent }
            ]
        });

        // Extract Title logic
        let title = `${gameName} 系统拆解`;
        let content = text;

        const titleMatch = text.match(/^#Title:\s*(.+)$/m);
        if (titleMatch) {
            title = titleMatch[1].trim();
            // Optionally remove the special title line from the visible content
            content = text.replace(/^#Title:\s*.+$/m, '').trim();
        } else {
            // Fallback: Try to grab the first # Heading
            const h1Match = text.match(/^#\s+(.+)$/m);
            if (h1Match) title = h1Match[1];
        }

        const { saveAnalysis } = await import('@/lib/storage');
        saveAnalysis({
            projectId,
            type: 'system',
            content: content,
            metadata: { prompt, title }
        });

        return NextResponse.json({
            content: text,
            projectId
        });

    } catch (error: any) {
        console.error('Analysis error:', error);
        return NextResponse.json({
            error: `AI 请求失败: ${error.message || '未知错误'}`
        }, { status: 500 });
    }
}
