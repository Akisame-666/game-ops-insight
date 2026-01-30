'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Book, Plus, Upload, Trash2, FileText, Image as ImageIcon, Link as LinkIcon, ExternalLink, Hash, Loader2 } from 'lucide-react';
import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { KnowledgeItem, KnowledgeCategory, KnowledgeType } from '@/types';
import { toast } from 'sonner';

export default function KnowledgeBasePage() {
    const params = useParams();
    const projectId = params.id as string;

    const [isLoading, setIsLoading] = useState(true);
    const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
    const [filterCategory, setFilterCategory] = useState<KnowledgeCategory | 'all'>('all');

    // Upload State
    const [isUploading, setIsUploading] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploadType, setUploadType] = useState<KnowledgeType>('text');

    // Form State
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const [newItemTitle, setNewItemTitle] = useState('');
    const [newItemContent, setNewItemContent] = useState('');
    const [newItemCategory, setNewItemCategory] = useState<KnowledgeCategory>('lore');
    const [newItemTags, setNewItemTags] = useState('');

    useEffect(() => {
        loadKnowledge();
    }, [projectId]);

    const loadKnowledge = async () => {
        try {
            const res = await fetch(`/api/projects/${projectId}/knowledge`);
            const data = await res.json();
            if (Array.isArray(data)) {
                setKnowledge(data);
            }
        } catch (e) {
            console.error('Failed to load knowledge', e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAdd = async () => {
        setIsUploading(true);
        let successCount = 0;
        let failCount = 0;

        try {
            // Handle Batch Upload for Files/Images
            if ((uploadType === 'file' || uploadType === 'image') && selectedFiles.length > 0) {
                const total = selectedFiles.length;
                const toastId = toast.loading(`准备上传 ${total} 个文件...`);

                for (let i = 0; i < total; i++) {
                    const file = selectedFiles[i];
                    toast.loading(`正在上传 ${i + 1}/${total}: ${file.name}`, { id: toastId });

                    try {
                        const formData = new FormData();
                        formData.append('category', newItemCategory);
                        formData.append('tags', newItemTags);
                        formData.append('type', uploadType);

                        // Use file name as title if batch upload, otherwise use user input for single file (or first file)
                        // Actually for batch, it's better to always default to filename unless user explicitly typed generic title?
                        // Let's use filename as title for batch simplicty to avoid identical titles.
                        formData.append('title', file.name);
                        formData.append('file', file);

                        const res = await fetch(`/api/projects/${projectId}/knowledge`, {
                            method: 'POST',
                            body: formData,
                        });

                        if (!res.ok) throw new Error('Upload failed');
                        successCount++;
                    } catch (err) {
                        console.error(`Failed to upload ${file.name}`, err);
                        failCount++;
                    }
                }

                toast.dismiss(toastId);
                if (failCount === 0) {
                    toast.success(`全部 ${successCount} 个文件上传成功！`);
                } else {
                    toast.warning(`上传完成：成功 ${successCount} 个，失败 ${failCount} 个`);
                }

                setShowUploadModal(false);
                setNewItemTitle('');
                setNewItemContent('');
                setNewItemTags('');
                setSelectedFiles([]);
                loadKnowledge();
                return; // Exit here for batch flow
            }

            // --- Existing Single Item Logic (Text / Link) ---
            const formData = new FormData();
            formData.append('category', newItemCategory);
            formData.append('tags', newItemTags);
            formData.append('type', uploadType);

            let finalTitle = newItemTitle;
            let finalContent = newItemContent;
            let originalUrl = '';

            if (uploadType === 'text') {
                formData.append('content', newItemContent);
                formData.append('title', newItemTitle);
            } else if (uploadType === 'link') {
                // 1. Scrape First
                toast.info('正在抓取网页内容...');
                try {
                    const scrapeRes = await fetch('/api/proxy/scrape', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ url: newItemContent })
                    });

                    if (!scrapeRes.ok) throw new Error('Scrape failed');

                    const scrapedData = await scrapeRes.json();

                    // Use scraped title if user didn't provide one
                    finalTitle = newItemTitle || scrapedData.title;
                    finalContent = scrapedData.content;
                    originalUrl = newItemContent; // Save original URL

                    formData.append('title', finalTitle);
                    formData.append('content', finalContent);
                    formData.append('originalUrl', originalUrl);

                } catch (scrapeError) {
                    console.error('Wiki Scrape Failed', scrapeError);
                    toast.error('网页抓取失败，将仅保存链接');
                    formData.append('title', newItemTitle || newItemContent);
                    formData.append('content', newItemContent); // Fallback to just URL
                }
            }

            // Note: File/Image handling moved to batch block above, but we keep this check for safety if someone tries single text flow?
            // Actually 'text' and 'link' fall through here.

            const res = await fetch(`/api/projects/${projectId}/knowledge`, {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                toast.success('添加成功');
                setShowUploadModal(false);
                setNewItemTitle('');
                setNewItemContent('');
                setNewItemTags('');
                setSelectedFiles([]);
                loadKnowledge();
            } else {
                toast.error('添加失败');
            }
        } catch (e) {
            console.error(e);
            toast.error('请求出错');
        } finally {
            setIsUploading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('确定删除这条知识吗？')) return;
        try {
            await fetch(`/api/projects/${projectId}/knowledge/${id}`, { method: 'DELETE' });
            setKnowledge(prev => prev.filter(k => k.id !== id));
            toast.success('已删除');
        } catch (e) {
            toast.error('删除失败');
        }
    };

    const categories: { id: KnowledgeCategory; label: string; icon: any }[] = [
        { id: 'lore', label: '世界观/剧情', icon: Book },
        { id: 'character', label: '角色相关', icon: ImageIcon },
        { id: 'wiki', label: 'Wiki档案', icon: FileText },
        { id: 'ui', label: 'UI/UX', icon: ImageIcon },
        { id: 'scene', label: '场景美术', icon: ImageIcon },
        { id: 'marketing', label: '宣发素材', icon: ImageIcon },
        { id: 'report', label: '分析报告', icon: FileText },
        { id: 'reference', label: '相关链接', icon: LinkIcon },
        { id: 'other', label: '其他', icon: Hash },
    ];

    const filteredKnowledge = filterCategory === 'all'
        ? knowledge
        : knowledge.filter(k => k.category === filterCategory);

    return (
        <div className="flex h-full flex-col p-8 space-y-6 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between flex-shrink-0">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">项目知识库 (Knowledge Base)</h2>
                    <p className="text-muted-foreground">管理游戏设定的参考资料，AI 分析时将自动引用这些内容。</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={async () => {
                            const toastId = toast.loading('正在分析所有图片，请勿关闭...', { duration: 100000 });
                            try {
                                const res = await fetch(`/api/projects/${projectId}/knowledge/analyze-images`, { method: 'POST' });
                                const data = await res.json();
                                if (data.processed > 0) {
                                    toast.success(`成功分析了 ${data.processed} 张图片！`);
                                    loadKnowledge();
                                } else {
                                    toast.info('暂无需要分析的图片');
                                }
                            } catch (e) {
                                toast.error('分析失败');
                            } finally {
                                toast.dismiss(toastId);
                            }
                        }}
                        className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-lg hover:bg-secondary/80 transition-colors shadow-sm text-sm"
                        title="自动分析所有未处理的图片内容"
                    >
                        <ImageIcon size={16} />
                        全量识别图片
                    </button>
                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors shadow-sm text-sm"
                    >
                        <Plus size={18} />
                        添加资料
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2 overflow-x-auto pb-2 flex-shrink-0 no-scrollbar">
                <button
                    onClick={() => setFilterCategory('all')}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${filterCategory === 'all' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}
                >
                    全部
                </button>
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setFilterCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 ${filterCategory === cat.id ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}
                    >
                        <cat.icon size={12} />
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Content Grid */}
            <div className="flex-1 overflow-y-auto min-h-0 pr-2 custom-scrollbar">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="animate-spin text-muted-foreground" />
                    </div>
                ) : filteredKnowledge.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50 space-y-4">
                        <Book size={48} />
                        <p>暂无资料，点击右上角添加</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
                        {filteredKnowledge.map((item) => (
                            <div key={item.id} className="group glass-card p-4 relative flex flex-col h-48 transition-all hover:scale-[1.01] hover:shadow-lg">
                                <div className="flex items-start justify-between mb-3">
                                    <div className={`p-2 rounded-lg ${item.type === 'image' ? 'bg-purple-500/10 text-purple-500' :
                                        item.type === 'link' ? 'bg-blue-500/10 text-blue-500' :
                                            item.type === 'file' ? 'bg-green-500/10 text-green-500' :
                                                'bg-orange-500/10 text-orange-500'
                                        }`}>
                                        {item.type === 'image' ? <ImageIcon size={18} /> :
                                            item.type === 'link' ? <LinkIcon size={18} /> :
                                                <FileText size={18} />}
                                    </div>
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="p-1.5 text-muted-foreground hover:text-red-500 rounded-md hover:bg-red-500/10 transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="font-semibold text-base line-clamp-1 mb-1" title={item.title}>{item.title}</h3>
                                <div className="text-xs text-muted-foreground mb-3 flex flex-wrap gap-1">
                                    <span className="bg-secondary px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider">{item.category}</span>
                                    {item.tags.map(tag => (
                                        <span key={tag} className="border border-border px-1.5 py-0.5 rounded text-[10px]">{tag}</span>
                                    ))}
                                </div>

                                <div className="flex-1 overflow-hidden relative">
                                    {item.type === 'image' ? (
                                        <div className="absolute inset-0 bg-secondary/50 rounded flex items-center justify-center text-xs text-muted-foreground text-center p-2">
                                            {item.originalUrl || 'Image File'}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-wrap">
                                            {item.content}
                                        </p>
                                    )}
                                </div>

                                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground/50">
                                    <span>Added {new Date(item.createdAt).toLocaleDateString()}</span>
                                    <span className="uppercase">{item.type}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Quick Add Modal */}
            {showUploadModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-background rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-border animate-in zoom-in-95 duration-200">
                        <div className="p-6 space-y-4">
                            <h3 className="text-lg font-semibold">添加新资料</h3>

                            {/* Tabs */}
                            <div className="flex p-1 bg-secondary/50 rounded-lg">
                                {[
                                    { id: 'text', label: '文本', icon: FileText },
                                    { id: 'link', label: '链接', icon: LinkIcon },
                                    { id: 'file', label: '文档', icon: Upload },
                                    { id: 'image', label: '图片', icon: ImageIcon },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => { setUploadType(tab.id as any); setSelectedFiles([]); }}
                                        className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-medium py-1.5 rounded-md transition-all ${uploadType === tab.id
                                            ? 'bg-background shadow-sm text-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                    >
                                        <tab.icon size={14} />
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs font-medium text-muted-foreground mb-1 block">
                                        {uploadType === 'link' ? '链接标题 (可选，AI可自动抓取)' : '标题'}
                                    </label>
                                    <input
                                        className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                                        placeholder={uploadType === 'file' ? '文件名 (自动填充)' : "例如：游戏世界观设定V1"}
                                        value={newItemTitle}
                                        onChange={e => setNewItemTitle(e.target.value)}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs font-medium text-muted-foreground mb-1 block">分类</label>
                                        <select
                                            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm outline-none"
                                            value={newItemCategory}
                                            onChange={e => setNewItemCategory(e.target.value as KnowledgeCategory)}
                                        >
                                            {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-medium text-muted-foreground mb-1 block">标签 (逗号分隔)</label>
                                        <input
                                            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm outline-none"
                                            placeholder="比如: v1.1, 角色"
                                            value={newItemTags}
                                            onChange={e => setNewItemTags(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* Dynamic Content Area */}
                                {uploadType === 'text' && (
                                    <div>
                                        <label className="text-xs font-medium text-muted-foreground mb-1 block">文本内容</label>
                                        <textarea
                                            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm h-32 outline-none resize-none"
                                            placeholder="在此处粘贴文本内容..."
                                            value={newItemContent}
                                            onChange={e => setNewItemContent(e.target.value)}
                                        />
                                    </div>
                                )}

                                {uploadType === 'link' && (
                                    <div>
                                        <label className="text-xs font-medium text-muted-foreground mb-1 block">目标链接 (URL)</label>
                                        <input
                                            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm outline-none"
                                            placeholder="https://wiki.example.com/..."
                                            value={newItemContent}
                                            onChange={e => setNewItemContent(e.target.value)}
                                        />
                                        <p className="text-[10px] text-muted-foreground mt-1">AI 将自动抓取该网页的正文内容。</p>
                                    </div>
                                )}

                                {(uploadType === 'file' || uploadType === 'image') && (
                                    <div>
                                        <label className="text-xs font-medium text-muted-foreground mb-1 block">
                                            选择文件 (支持多选)
                                        </label>
                                        <div className="border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center justify-center text-center hover:bg-secondary/20 transition-colors cursor-pointer relative">
                                            <input
                                                type="file"
                                                multiple
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                                accept={uploadType === 'image' ? "image/*" : ".docx,.xlsx,.md,.txt,.pdf"}
                                                onChange={(e) => {
                                                    if (e.target.files) {
                                                        setSelectedFiles(Array.from(e.target.files));
                                                    }
                                                }}
                                            />
                                            {selectedFiles.length > 0 ? (
                                                <div className="text-primary font-medium flex flex-col items-center gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <FileText size={16} />
                                                        已选择 {selectedFiles.length} 个文件
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {selectedFiles.slice(0, 3).map(f => f.name).join(', ')}
                                                        {selectedFiles.length > 3 && `...等`}
                                                    </p>
                                                </div>
                                            ) : (
                                                <>
                                                    <Upload className="text-muted-foreground mb-2" size={24} />
                                                    <p className="text-sm text-foreground">点击或拖拽上传</p>
                                                    <p className="text-[10px] text-muted-foreground mt-1">
                                                        {uploadType === 'image' ? '支持 JPG, PNG (可批量)' : '支持 Docx, Excel, Markdown (可批量)'}
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="bg-secondary/30 p-4 flex justify-end gap-2 border-t border-border">
                            <button
                                onClick={() => setShowUploadModal(false)}
                                className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary transition-colors"
                            >
                                取消
                            </button>
                            <button
                                onClick={handleAdd}
                                disabled={isUploading || (!newItemContent && selectedFiles.length === 0)}
                                className="px-4 py-2 rounded-lg text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                            >
                                {isUploading ? '处理中...' : '确认添加'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
