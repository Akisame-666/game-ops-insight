
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export const maxDuration = 60;

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const projectId = formData.get('projectId') as string;
        const fileName = formData.get('fileName') as string;
        const gameName = formData.get('gameName') as string || '未知游戏';
        const file = formData.get('file') as File | null;

        const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: '未配置 API Key。' },
                { status: 500 }
            );
        }

        let filePart: any = undefined;
        let textPrompt = '';

        if (file) {
            // Handle File Upload via Inline Base64 (Method 2)
            const buffer = await file.arrayBuffer();
            const base64Data = Buffer.from(buffer).toString('base64');
            const mimeType = file.type;

            filePart = {
                inlineData: {
                    data: base64Data,
                    mimeType: mimeType,
                }
            };
            textPrompt = `请分析这个关于游戏《${gameName}》的入局体验视频（文件名为 "${fileName}"）。请先描述视频前 10 秒的画面内容，证明你看到了视频。`;
        } else {
            textPrompt = `请分析游戏《${gameName}》的入局体验 (未提供视频文件，仅根据名称分析)。`;
        }

        // Context Injection Logic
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
你是一位游戏体验设计师 (UX Designer)，专注于分析游戏《${gameName}》的“入局体验” (First Time User Experience, FTUE)。
请结合该游戏的已知信息（如类型、受众），基于用户上传的游戏流程视频/截图，进行深入分析。
${contextPrompt}

**引用规范**：
- 分析过程中如果引用了“项目已知情报”，请直接在括号中注明资料标题，例如：*(来源: wiki_hero)*。
- **禁止**使用 "资料1"、"资料2" 这种无意义的数字编号。

**核心指令**：
- 第一行必须输出报告标题，格式必须为：\`#Title: 标题内容\`。
- 标题内容要求：**自动总结本次分析的核心主题，20个字以内，不要包含书名号**。例如 "新手引导心流曲线分析"。
- 第二行开始正常输出报告正文（Markdown格式）。

**分析维度**：
1. **心流设计 (Flow)**：前 15 分钟的难度曲线与正反馈频率。
2. **钩子 (Hook/Aha Moment)**：爽点出现在第几分钟？
3. **流失风险点**：哪里可能导致玩家不耐烦？

**输出要求**：
- 包含一个 Mermaid xy-chart 图表展示“心流体验曲线” (Cognitive Load vs Time)。
- **Mermaid 注意事项**：**必须**将包含特殊字符（如括号、空格、标点）的节点标签用**双引号**包裹，防止语法错误。例如：id["Label Text (Info)"]。
- 输出 Markdown 格式。
- 语言：**中文**。
        `;

        // Use Native SDK Client
        const genAI = new GoogleGenerativeAI(apiKey);
        // Reverting to gemini-2.5-flash
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            systemInstruction: systemPrompt
        });

        // IMPORTANT: Best practices say explicitly: "place the text prompt *after* the video part"
        const parts = [
            ...(filePart ? [filePart] : []),
            { text: textPrompt }
        ];

        const result = await model.generateContent(parts);
        let text = result.response.text();

        // Append Debug Info
        if (filePart) {
            text += `\n\n---\n**Debug Info**:\n- Method: Inline Base64\n- Model: gemini-2.5-flash\n- Size: ${(filePart.inlineData.data.length / 1024 / 1024).toFixed(2)} MB (Base64)`;
        }

        // Extract Title logic
        let title = `${fileName} FTUE 分析`;
        let content = text;

        const titleMatch = text.match(/^#Title:\s*(.+)$/m);
        if (titleMatch) {
            title = titleMatch[1].trim();
            content = text.replace(/^#Title:\s*.+$/m, '').trim();
        } else {
            const h1Match = text.match(/^#\s+(.+)$/m);
            if (h1Match) title = h1Match[1];
        }

        const { saveAnalysis } = await import('@/lib/storage');
        saveAnalysis({
            projectId,
            type: 'ftue',
            content: content,
            metadata: { fileName, title }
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
