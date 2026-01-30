'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Megaphone, Link as LinkIcon, Film, Loader2, Play, Ban } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { HistoryList } from '@/components/history-list';
import { AnalysisResult } from '@/types';

export default function UAAnalysisPage() {
    const params = useParams();
    const projectId = params.id as string;

    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [adLink, setAdLink] = useState('');
    const [activeTab, setActiveTab] = useState<'link' | 'upload'>('link');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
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
                const res = await fetch(`/api/projects/${projectId}/analyses?type=ua`);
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

        // Reset inputs first
        setAdLink('');
        setSelectedFile(null);

        // Restore inputs from metadata if available
        if (item.metadata?.type === 'link' && item.metadata.content) {
            setActiveTab('link');
            setAdLink(item.metadata.content);
        } else if (item.metadata?.type === 'upload') {
            setActiveTab('upload');
            // We cannot restore the File object, but we switch to the tab
        }
    };

    const handleNewAnalysis = () => {
        setSelectedId(null);
        setResult(null);
        setAdLink('');
        setSelectedFile(null);
    };

    const validateAndSetFile = (file: File) => {
        if (!file.type.startsWith('video/')) {
            alert('请上传视频文件');
            return;
        }
        setSelectedFile(file);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation(); // Stop propagation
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
        if (activeTab === 'link' && !adLink.trim()) return;
        if (activeTab === 'upload' && !selectedFile) return;

        setIsLoading(true);
        if (!selectedId) {
            setResult(null);
        }

        try {
            const formData = new FormData();
            formData.append('projectId', projectId);
            formData.append('type', activeTab);
            formData.append('content', activeTab === 'link' ? adLink : selectedFile?.name || '');
            formData.append('gameName', projectName || '未知游戏'); // Send gameName
            if (activeTab === 'upload' && selectedFile) {
                formData.append('file', selectedFile);
            }

            const res = await fetch('/api/analyze/ua', {
                method: 'POST',
                // Content-Type header is set automatically by browser with boundary for FormData
                body: formData,
            });

            if (res.ok) {
                const data = await res.json();
                setResult(data.content);

                // Refresh history
                try {
                    const hRes = await fetch(`/api/projects/${projectId}/analyses?type=ua`);
                    const hData = await hRes.json();
                    if (hData && Array.isArray(hData)) {
                        setHistory(hData);
                        if (hData.length > 0) {
                            selectHistoryItem(hData[0]);
                        }
                    }
                } catch (e) {
                    console.error('History refresh failed', e);
                }
            } else {
                const errData = await res.json().catch(() => ({}));
                const errMsg = errData.error || '请求失败，请检查网络或重试';
                setResult(`**错误：** ${errMsg}`);
                console.error('API Error:', errMsg);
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
                const hRes = await fetch(`/api/projects/${projectId}/analyses?type=ua`);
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
                            <h2 className="text-3xl font-bold tracking-tight">买量素材分析 (UA Creative)</h2>
                            <p className="text-muted-foreground">
                                快速拆解爆款素材，多维度分析产出素材报告。
                            </p>
                        </div>
                        <div className="glass-card p-6 space-y-6 flex flex-col h-fit">
                            <div className="flex items-center gap-2 text-primary font-medium">
                                <Megaphone size={18} />
                                素材输入
                            </div>

                            <div className="flex space-x-2 bg-secondary/30 p-1 rounded-lg">
                                <button
                                    onClick={() => setActiveTab('link')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'link' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    <LinkIcon size={16} /> 链接
                                </button>
                                <button
                                    onClick={() => setActiveTab('upload')}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'upload' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                                >
                                    <Film size={16} /> 上传
                                </button>
                            </div>

                            {activeTab === 'link' ? (
                                <div className="space-y-2">
                                    <label className="text-sm text-muted-foreground">目前 Google API 仅支持分析 YouTube 链接</label>

                                    {/* Dynamic Warning/Success Message */}
                                    {adLink && (
                                        (() => {
                                            const isYT = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/.test(adLink);
                                            if (isYT) {
                                                return (
                                                    <div className="text-xs text-green-600 bg-green-50 dark:bg-green-900/10 p-2 rounded border border-green-100 dark:border-green-900/20 mb-2 flex items-center gap-2">
                                                        <span>✅</span> 已识别 YouTube 链接，AI 可直接观看分析。
                                                    </div>
                                                );
                                            } else {
                                                return (
                                                    <div className="text-xs text-orange-500 bg-orange-50 dark:bg-orange-900/10 p-2 rounded border border-orange-100 dark:border-orange-900/20 mb-2">
                                                        <span>⚠️</span> 暂不支持直接分析 YouTube 以外的链接（无法读取画面）。
                                                        <br />
                                                        **强烈建议下载视频后使用右侧「上传」功能**，以获得精确分析。
                                                    </div>
                                                );
                                            }
                                        })()
                                    )}

                                    <input
                                        type="text"
                                        value={adLink}
                                        onChange={(e) => setAdLink(e.target.value)}
                                        placeholder="粘贴 YouTube 链接到此处"
                                        className="w-full bg-secondary/30 border border-border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-sm"
                                    />
                                </div>
                            ) : (
                                // Changed from <label> to <div> and removed input to prevent clicking
                                // Changed back to label for click support
                                <label
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    className={`
                                    border border-dashed rounded-[20px] p-8 flex flex-col items-center justify-center text-center 
                                    transition-all duration-200 relative group select-none
                                    ${isDragging
                                            ? 'border-primary bg-primary/5 ring-4 ring-primary/10 scale-[0.99]'
                                            : 'border-neutral-200 dark:border-white/10 bg-secondary/5 hover:bg-secondary/10 hover:border-primary/30'}
                                    cursor-pointer outline-none
                                `}
                                >
                                    <input
                                        type="file"
                                        className="hidden"
                                        // create-react-app issue: accept attribute causes hang with TUN mode on Windows
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) validateAndSetFile(file);
                                        }}
                                    />

                                    {selectedFile ? (
                                        <div className="flex flex-col items-center text-primary animate-in fade-in zoom-in duration-300">
                                            <Film size={32} className="mb-2" />
                                            <span className="font-medium underline break-all px-4">{selectedFile.name}</span>
                                            <span className="text-xs text-muted-foreground mt-1">
                                                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB - 点击或拖拽更换
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
                                            <div className={`mb-3 p-4 rounded-full transition-colors ${isDragging ? 'bg-primary/20 text-primary' : 'bg-background shadow-lg text-muted-foreground group-hover:text-primary'}`}>
                                                <Film size={24} />
                                            </div>
                                            <h3 className="text-sm font-semibold mb-1 text-foreground/80">请直接拖拽文件到此处上传</h3>
                                            <p className="text-xs text-muted-foreground/70 max-w-xs">
                                                （TUN模式下点击上传会卡顿）
                                            </p>
                                        </div>
                                    )}
                                </label>
                            )}

                            <button
                                onClick={handleAnalyze}
                                disabled={isLoading || (activeTab === 'link' && !adLink) || (activeTab === 'upload' && !selectedFile)}
                                className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-green-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="animate-spin" size={18} />
                                        正在逐帧分析...
                                    </>
                                ) : (
                                    <>
                                        <Play size={18} />
                                        {selectedId ? '重新分析' : '开始素材分析'}
                                    </>
                                )}
                            </button>
                        </div>

                    </div>

                    <div className="glass-card flex flex-col h-full overflow-hidden">
                        {isLoading ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-4 p-8">
                                <div className="relative w-16 h-16">
                                    <div className="absolute inset-0 border-t-2 border-green-500 rounded-full animate-spin"></div>
                                    <div className="absolute inset-2 border-t-2 border-emerald-300 rounded-full animate-spin reverse-spin"></div>
                                </div>
                                <p className="animate-pulse text-sm">正在使用当前模型 model=Gemini 2.5 Flash 分析中，请稍等…</p>
                            </div>
                        ) : result ? (
                            <MarkdownRenderer
                                content={result}
                                className="h-full"
                                title={history.find(h => h.id === selectedId)?.metadata?.title || (selectedId ? "买量素材分析" : undefined)}
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 p-8">
                                <Megaphone size={48} className="mb-4" />
                                <p>输入链接或上传视频查看拆解</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
