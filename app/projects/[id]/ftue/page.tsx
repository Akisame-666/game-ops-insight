'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Video, Upload, PlayCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { HistoryList } from '@/components/history-list';
import { AnalysisResult } from '@/types';

export default function FTUEAnalysisPage() {
    const params = useParams();
    const projectId = params.id as string;

    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [history, setHistory] = useState<AnalysisResult[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [projectName, setProjectName] = useState<string>('');

    // Load Project Details
    useEffect(() => {
        const loadProject = async () => {
            if (!projectId) return;
            try {
                const res = await fetch(`/api/projects/${projectId}`);
                const data = await res.json();
                if (data && data.name) {
                    setProjectName(data.name);
                }
            } catch (e) {
                console.error('Failed to load project details', e);
            }
        };
        loadProject();
    }, [projectId]);

    // Initial load for history
    useEffect(() => {
        const loadHistory = async () => {
            if (!projectId) return;
            try {
                const res = await fetch(`/api/projects/${projectId}/analyses?type=ftue`);
                const data = await res.json();
                if (data && Array.isArray(data)) {
                    setHistory(data);
                    if (data.length > 0) {
                        selectHistoryItem(data[0]);
                    }
                }
            } catch (err) {
                console.error('Failed to load history', err);
            }
        };
        loadHistory();
    }, [projectId]);

    const selectHistoryItem = (item: AnalysisResult) => {
        setSelectedId(item.id);
        setResult(item.content);
        // Note: We cannot restore the actual File object from metadata
    };

    const handleNewAnalysis = () => {
        setSelectedId(null);
        setResult(null);
        setFile(null);
    };

    const validateAndSetFile = (file: File) => {
        if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
            alert('请上传视频或图片文件');
            return;
        }
        setFile(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            validateAndSetFile(file);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleAnalyze = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setIsLoading(true);
        if (!selectedId) {
            setResult(null);
        }

        try {
            const formData = new FormData();
            formData.append('projectId', projectId);
            formData.append('fileName', file.name);
            formData.append('gameName', projectName || '未知游戏'); // Send gameName
            formData.append('file', file);

            const res = await fetch('/api/analyze/ftue', {
                method: 'POST',
                // Content-Type set automatically
                body: formData,
            });

            if (res.ok) {
                const data = await res.json();
                setResult(data.content);

                // Refresh history
                const hRes = await fetch(`/api/projects/${projectId}/analyses?type=ftue`);
                const hData = await hRes.json();
                if (hData && Array.isArray(hData)) {
                    setHistory(hData);
                    if (hData.length > 0) {
                        selectHistoryItem(hData[0]);
                    }
                }
            }
        } catch (error) {
            console.error('Analysis failed', error);
            setResult('**错误：** 分析失败，请重试。');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (item: AnalysisResult) => {
        try {
            const res = await fetch(`/api/projects/${projectId}/analyses/${item.id}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                // Refresh history
                const hRes = await fetch(`/api/projects/${projectId}/analyses?type=ftue`);
                const hData = await hRes.json();
                if (hData && Array.isArray(hData)) {
                    setHistory(hData);
                    // If we deleted the selected item, fallback to the newest one or clear selection
                    if (selectedId === item.id) {
                        if (hData.length > 0) {
                            selectHistoryItem(hData[0]);
                        } else {
                            handleNewAnalysis();
                        }
                    }
                }
            } else {
                alert('删除失败，请重试');
            }
        } catch (err) {
            console.error('Failed to delete analysis', err);
            alert('删除出错');
        }
    };

    return (
        <div className="flex h-full">
            <div className="w-48 flex-shrink-0">
                <HistoryList
                    history={history}
                    selectedId={selectedId}
                    onSelect={selectHistoryItem}
                    onNew={handleNewAnalysis}
                    onDelete={handleDelete}
                    className="h-full"
                />
            </div>

            <div className="flex-1 flex flex-col p-8 space-y-4 overflow-hidden h-full">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 h-full min-h-0">
                    {/* Left Column: Header + Input */}
                    <div className="space-y-6 flex flex-col overflow-y-auto pr-2 custom-scrollbar">
                        <div className="space-y-1 flex-shrink-0">
                            <h2 className="text-3xl font-bold tracking-tight">入局体验分析 (FTUE) <span className="text-primary text-base font-normal ml-2">新手引导体验</span></h2>
                            <p className="text-muted-foreground">
                                分析游戏前 15 分钟的内容，优化留存率、心流体验和钩子设计。
                            </p>
                        </div>
                        <div className="glass-card p-6 space-y-6 flex flex-col h-fit">
                            <div className="flex items-center gap-2 text-primary font-medium">
                                <Video size={18} />
                                上传游戏录屏
                            </div>

                            {/* Changed from <label> to <div> and removed input to prevent clicking */}
                            {/* Changed back to label for click support with performance fix */}
                            <label
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                className={`
                                border border-dashed rounded-[20px] p-8 flex flex-col items-center justify-center text-center 
                                transition-all duration-200 relative overflow-hidden group select-none
                                ${isDragging
                                        ? 'border-primary bg-primary/5 ring-4 ring-primary/10 scale-[0.99]'
                                        : 'border-neutral-200 dark:border-white/10 bg-secondary/5 hover:bg-secondary/10 hover:border-primary/30'}
                                cursor-pointer outline-none
                            `}
                            >
                                <input
                                    type="file"
                                    className="hidden"
                                    // accept attribute causes hang with TUN mode
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) validateAndSetFile(file);
                                    }}
                                />

                                {file ? (
                                    <div className="text-primary flex flex-col items-center animate-in fade-in zoom-in duration-300">
                                        <PlayCircle size={48} className="mb-2" />
                                        <span className="font-medium underline">{file.name}</span>
                                        <span className="text-xs text-muted-foreground mt-1">准备就绪 - 点击或拖拽更换</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
                                        <div className={`mb-4 p-4 rounded-full transition-colors ${isDragging ? 'bg-primary/20 text-primary' : 'bg-background shadow-lg text-muted-foreground group-hover:text-primary'}`}>
                                            <Upload className="" size={32} />
                                        </div>
                                        <h3 className="text-lg font-semibold mb-1 text-foreground/80">请直接拖拽文件到此处上传</h3>
                                        <p className="text-sm text-muted-foreground/70 max-w-xs">
                                            （TUN模式下点击上传会卡顿）
                                        </p>
                                    </div>
                                )}
                            </label>

                            <button
                                onClick={handleAnalyze}
                                disabled={isLoading || !file}
                                className="w-full bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-orange-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="animate-spin" size={18} />
                                        正在分析游戏视频...
                                    </>
                                ) : (
                                    <>
                                        <Video size={18} />
                                        {selectedId ? '重新分析' : '开始 FTUE 分析'}
                                    </>
                                )}
                            </button>
                        </div>

                    </div>

                    <div className="glass-card flex flex-col h-full overflow-hidden">
                        {isLoading ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-4 p-8">
                                <div className="relative w-16 h-16">
                                    <div className="absolute inset-0 border-t-2 border-orange-500 rounded-full animate-spin"></div>
                                    <div className="absolute inset-2 border-t-2 border-yellow-500 rounded-full animate-spin reverse-spin"></div>
                                </div>
                                <p className="animate-pulse text-sm">正在检测心流状态和流失风险...</p>
                            </div>
                        ) : result ? (
                            <MarkdownRenderer
                                content={result}
                                className="h-full"
                                title={history.find(h => h.id === selectedId)?.metadata?.title || (selectedId ? "入局体验分析" : undefined)}
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 p-8">
                                <Upload size={48} className="mb-4" />
                                <p>上传游戏视频以查看洞察</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
