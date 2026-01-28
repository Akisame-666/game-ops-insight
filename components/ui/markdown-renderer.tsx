'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createPortal } from 'react-dom';
import { toPng } from 'html-to-image';
import { MermaidDiagram } from './mermaid-diagram';
import { cn } from '@/lib/utils';
import { Download, Printer, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useState, useEffect } from 'react';

interface MarkdownRendererProps {
    content: string;
    className?: string;
    title?: string;
}

export function MarkdownRenderer({ content, className, title }: MarkdownRendererProps) {
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleExport = async () => {
        const node = document.getElementById('report-content');
        if (!node) return;

        try {
            const dataUrl = await toPng(node, {
                backgroundColor: '#ffffff', // Ensure white background
                pixelRatio: 2, // High resolution
                cacheBust: true,
            });

            const timestamp = new Date().toISOString().split('T')[0];
            const safeTitle = (title || 'analysis-report').replace(/[^a-z0-9\u4e00-\u9fa5\-_]/gi, '_');
            const filename = `${safeTitle}_${timestamp}.png`;

            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Failed to export image:', error);
            alert('导出图片失败，请重试');
        }
    };

    const toggleFullScreen = () => {
        setIsFullScreen(!isFullScreen);
    };

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
    const handleResetZoom = () => setZoom(1);

    const rendererContent = (
        <div className={cn(
            "flex flex-col transition-all duration-300 relative",
            isFullScreen ? "fixed inset-0 z-[100] bg-background" : "h-full w-full",
            className
        )}>
            {/* Print Styles & Scrollbar Override */}
            {/* Print Styles & Scrollbar Override */}
            {/* Scrollbar Styles */}
            <style jsx global>{`
                /* Restore Scrollbar for Content Area */
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background-color: rgba(0, 0, 0, 0.1);
                    border-radius: 10px;
                }
                .dark .custom-scrollbar::-webkit-scrollbar-thumb {
                    background-color: rgba(255, 255, 255, 0.1);
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background-color: rgba(0, 0, 0, 0.2);
                }
            `}</style>

            {/* Main "Surface" Card - Contains Toolbar & Content */}
            <div className={cn(
                "flex flex-col h-full bg-card shadow-2xl overflow-hidden border border-white/10", // The Card Container
                isFullScreen ? "rounded-none" : "rounded-[32px]"
            )}>

                {/* 1. Fixed Toolbar */}
                <div className="h-16 shrink-0 flex items-center justify-between px-6 border-b border-black/5 dark:border-white/5 bg-card/50 backdrop-blur-xl z-20 print:hidden relative">

                    {/* Left: Title */}
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground/70 overflow-hidden">
                        <div className="w-2 h-2 shrink-0 rounded-full bg-green-500/50" />
                        <span className="truncate max-w-md" title={title || "Analysis Report"}>
                            {title || "Analysis Report"}
                        </span>
                    </div>

                    {/* Right: Tools */}
                    <div className="flex items-center gap-1">
                        {/* Zoom Controls */}
                        <div className="flex items-center gap-0.5 border-r border-black/5 dark:border-white/10 pr-3 mr-3 h-8">
                            <button onClick={handleZoomOut} className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors" title="缩小">
                                <ZoomOut size={16} strokeWidth={2} />
                            </button>
                            <span className="text-xs font-medium w-10 text-center text-neutral-500 tabular-nums select-none">{Math.round(zoom * 100)}%</span>
                            <button onClick={handleZoomIn} className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors" title="放大">
                                <ZoomIn size={16} strokeWidth={2} />
                            </button>
                            <button onClick={handleResetZoom} className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors ml-1" title="重置">
                                <RotateCcw size={14} strokeWidth={2} />
                            </button>
                        </div>

                        <button
                            onClick={toggleFullScreen}
                            className="p-2 rounded-lg text-neutral-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            title={isFullScreen ? "退出全屏" : "全屏阅读"}
                        >
                            {isFullScreen ? <Minimize2 size={18} strokeWidth={2} /> : <Maximize2 size={18} strokeWidth={2} />}
                        </button>

                        <button
                            onClick={handleExport}
                            className="p-2 rounded-lg text-neutral-400 hover:text-primary hover:bg-primary/10 transition-colors"
                            title="导出为图片 (PNG)"
                        >
                            <Download size={18} strokeWidth={2} />
                        </button>
                    </div>
                </div>

                {/* 2. Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-card print-content-container">
                    <div
                        id="print-zoom-container"
                        className={cn(
                            "origin-top", // Removed transition-transform to prevent lag
                            !isFullScreen && "w-full"
                        )}
                        style={{ transform: `scale(${zoom})`, marginBottom: `${(zoom - 1) * 100}%` }}
                    >
                        <div
                            id="report-content"
                            className="max-w-5xl mx-auto py-8 px-8 prose prose-neutral dark:prose-invert max-w-none"
                        >
                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    code({ node, className, children, ...props }) {
                                        const match = /language-(\w+)/.exec(className || '');
                                        const isMermaid = match && match[1] === 'mermaid';
                                        if (isMermaid) {
                                            return <MermaidDiagram chart={String(children).replace(/\n$/, '')} />;
                                        }
                                        return <code className={className} {...props}>{children}</code>;
                                    },
                                    // Apple Official Website Typography
                                    h1: ({ children }) => <h1 className="text-4xl font-extrabold text-foreground tracking-tighter mb-10 mt-6">{children}</h1>,
                                    h2: ({ children }) => <h2 className="text-2xl font-bold text-foreground/90 mt-12 mb-6 tracking-tight">{children}</h2>,
                                    h3: ({ children }) => <h3 className="text-xl font-semibold text-foreground/80 mt-8 mb-4 tracking-tight">{children}</h3>,
                                    p: ({ children }) => <p className="text-[17px] text-[#1d1d1f] dark:text-[#f5f5f7] leading-relaxed text-justify mb-6">{children}</p>,
                                    ul: ({ children }) => <ul className="list-disc list-outside ml-5 mb-6 space-y-1 text-foreground/80">{children}</ul>,
                                    ol: ({ children }) => <ol className="list-decimal list-outside ml-5 mb-6 space-y-1 text-foreground/80">{children}</ol>,
                                    blockquote: ({ children }) => <blockquote className="border-l-[3px] border-primary/20 pl-4 italic text-muted-foreground my-6">{children}</blockquote>,
                                    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                                }}
                            >
                                {content}
                            </ReactMarkdown>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    if (mounted && isFullScreen) {
        return createPortal(rendererContent, document.body);
    }

    return rendererContent;
}
