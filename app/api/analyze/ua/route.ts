
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextResponse } from 'next/server';

export const maxDuration = 60;

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const projectId = formData.get('projectId') as string;
        const type = formData.get('type') as string;
        const content = formData.get('content') as string; // URL or text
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

        if (type === 'upload' && file) {
            // ...
            const buffer = await file.arrayBuffer();
            const base64Data = Buffer.from(buffer).toString('base64');
            const mimeType = file.type;

            filePart = {
                inlineData: {
                    data: base64Data,
                    mimeType: mimeType,
                }
            };
            textPrompt = `请先描述你在这个视频第一帧看到了什么？然后分析这个关于游戏《${gameName}》的买量视频素材。如果无法看到视频画面，请直接回复“无法读取视频”。`;
        } else {
            // Handle URL or Text
            textPrompt = `分析游戏《${gameName}》的素材：${content} (${type})`;
        }

        // Context Injection Logic
        const { getProjectKnowledge } = await import('@/lib/storage');
        const knowledgeItems = getProjectKnowledge(projectId);

        let contextPrompt = '';
        if (knowledgeItems.length > 0) {
            contextPrompt = `\n\n**项目已知情报 (Project Context)**：\n请参考以下关于游戏《${gameName}》的已知资料进行分析：\n`;
            knowledgeItems.forEach((item) => {
                contextPrompt += `\n[资料: ${item.title}] (类型: ${item.category}, 标签: ${item.tags.join(', ')}):\n${item.content.substring(0, 2000)}\n`;
            });
            contextPrompt += `\n(情报引用结束)\n`;
        }

        const systemPrompt = `
你是一位资深买量素材分析师。请分析用户提供的关于游戏《${gameName}》的广告素材。
你必须结合该游戏的已知信息（如玩法类型、目标受众、美术风格）进行深度分析。
${contextPrompt}

**引用规范**：
- 分析过程中如果引用了“项目已知情报”，请直接在括号中注明资料标题，例如：*(来源: wiki_hero)*。
- **禁止**使用 "资料1"、"资料2" 这种无意义的数字编号。

**核心指令**：
- 第一行必须输出报告标题，格式必须为：\`#Title: 标题内容\`。
- 标题内容要求：**自动总结本次分析的核心主题，20个字以内，不要包含书名号**。例如 "传奇类手游高转化买量素材分析"。
- 第二行开始正常输出报告正文（Markdown格式）。

**分析结构**：
1. **素材卖点 (Selling Point)**
   - **展示玩法**：视频中展示的主要玩法是什么？
   - **关联性**：该玩法与游戏实际核心玩法的关联程度如何？

2. **素材真实性 (Authenticity & Retention)**
   - **入局吻合度**：重点判断素材展示的内容是否符合游戏 **“新手引导(FTUE)”** 或 **“前期体验”** 阶段？
   - **承接判断**：如果素材符合入局体验（哪怕不符合后期玩法），则判定承接能力强（低落差）；反之如果完全虚假，则判定落差大。

3. **黄金 3 秒 (Golden 3s Hook)**
   - **吸睛点**：开头 3 秒抓眼球的核心是什么？
   - **类型标签**：属于哪类刺激？（猎奇 / 有趣玩法 / 冲突矛盾 / 解压 / 数值进化 / 特效炸裂）

4. **视频节奏 (Pacing)**
   - **切分**：视频大致被分为几个片段？
   - **变化点**：在第几秒出现了明显的节奏变化或高潮？

5. **脚本套路 (Script Pattern)**
   - **类型归纳**：属于哪种脚本模型？（逆袭反转 / 攻略教学 / 纯玩法展示 / 纯美术展示 / 真人剧情）

6. **吸量元素 (Attraction Elements)**
   - **核心爽点**：靠什么吸引点击？（如：数字增长的快感、割草的解压感、IP影响力、角色魅力）

7. **竞品对比 (Competitive Analysis)**
   - **差异化分析**：对比同类型热门竞品（请基于你的知识库和互联网知识储备自动匹配 2-3 款竞品），该素材在视觉表现、剧情切入或玩法展示上有哪些“反套路”或“微创新”？
   - **胜出理由**：为什么用户会更倾向于点击这个素材？

8. **核心借鉴 (Key Takeaways)**
   - **本质洞察**：抛开表象，该素材成功的核心原因是什么？
   - **必抄点**：如果只学一点，应该学什么？

9. **场景细节 (Scene Details)**
   - **巧思挖掘**：场景布置、背景元素、UI动效或色彩搭配中，有哪些不容易被发现但提升了观感的细节？

10. **创意衍生 (Creative Derivatives)**
   - **指令**：基于第8点得出的“最值得借鉴点”，创作 1 个新的广告脚本。
   - **创意标题**：[给创意起个名字]
   - **创意概述**：[简要说明创意核心]
   - **脚本流程**：[详细的分镜描述、台词、动作]

11. **AI 视频生成提示词 (GenAI Prompts)**
   - **Veo/Sora Prompt**：请反推如果用生成式 AI (如 Veo, Sora) 制作类似该视频的素材，应该使用什么样的英文提示词？
   - **关键要求**：**必须**在开头标注建议的画面比例（是 **16:9 横屏** 还是 **9:16 竖屏**）。
   - **内容包含**：镜头语言(Camera Movement)、光影(Lighting)、动态(Motion)及核心主体描述。

**输出要求**：
- **拒绝堆砌辞藻**：拒绝“颗粒度”、“底层逻辑”、“赋能”等互联网黑话。保持朴实、直接、数据导向的专业风格。
- 输出 Markdown 格式。
- 语言：**中文**。
- **Mermaid 注意事项**：如果生成 Mermaid 图表，**必须**将包含特殊字符（如括号、空格、标点）的节点标签用**双引号**包裹。例如：id["Label Text (Info)"]。
        `;

        // Use Native SDK Client
        const genAI = new GoogleGenerativeAI(apiKey);
        // Reverting to gemini-2.5-flash as requested by user
        console.log(`Processing UA request: type=${type}, model=gemini-2.5-flash, contextItems=${knowledgeItems.length}`);
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash',
            systemInstruction: systemPrompt
        });

        // IMPORTANT: Best practices say explicitly: "place the text prompt *after* the video part"
        const parts: any[] = [];

        // Helper to check for YouTube URL
        const isYouTubeUrl = (url: string) => {
            const pattern = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
            return pattern.test(url);
        };

        if (type === 'upload' && file) {
            // ... (existing upload logic)
            // ...
            const buffer = await file.arrayBuffer();
            const base64Data = Buffer.from(buffer).toString('base64');
            filePart = {
                inlineData: {
                    data: base64Data,
                    mimeType: file.type,
                }
            };
            parts.push(filePart);
            textPrompt = `请先描述视频开头的**视觉画面**和**听觉元素**（BGM/音效/台词）。然后全方位分析这个关于游戏《${gameName}》的买量视频素材。`;

        } else if (type === 'link' && isYouTubeUrl(content)) {
            // Handle YouTube URL Natively
            parts.push({
                fileData: {
                    mimeType: 'video/mp4', // API requires a mimeType, 'video/mp4' is safe default for YT
                    fileUri: content
                }
            });
            textPrompt = `分析这个关于游戏《${gameName}》的 YouTube 视频素材：${content}`;
        } else {
            // Handle Other URLs (Text Only)
            textPrompt = `分析游戏《${gameName}》的素材链接：${content} (${type})。\n注意：这是一条非 YouTube 链接，你无法直接观看视频内容。请尝试根据 URL 文本特征、知名度或你的知识库中可能存在的相关信息进行分析。如果完全无法推断，请诚实回答“无法读取外部视频内容，建议上传视频文件”。`;
        }

        parts.push({ text: textPrompt });

        const result = await model.generateContent(parts);
        let text = result.response.text();

        // Append Debug Info
        if (filePart) {
            text += `\n\n---\n**Debug Info**:\n- Method: Inline Base64\n- Model: gemini-2.5-flash\n- Size: ${(filePart.inlineData.data.length / 1024 / 1024).toFixed(2)} MB (Base64)`;
        }

        // Extract Title logic
        let title = `${type === 'upload' ? '买量素材分析' : '竞品素材分析'}`;
        let generatedContent = text;

        const titleMatch = text.match(/^#Title:\s*(.+)$/m);
        if (titleMatch) {
            title = titleMatch[1].trim();
            generatedContent = text.replace(/^#Title:\s*.+$/m, '').trim();
        } else {
            const h1Match = text.match(/^#\s+(.+)$/m);
            if (h1Match) title = h1Match[1];
        }

        const { saveAnalysis } = await import('@/lib/storage');
        saveAnalysis({
            projectId,
            type: 'ua',
            content: generatedContent,
            metadata: { type, content: file ? file.name : content, title }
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
