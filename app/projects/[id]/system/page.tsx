'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Send, FileUp, Loader2, Sparkles, LayoutDashboard } from 'lucide-react';
import { motion } from 'framer-motion';
import { MarkdownRenderer } from '@/components/ui/markdown-renderer';
import { HistoryList } from '@/components/history-list';
import { AnalysisResult } from '@/types';

export default function SystemAnalysisPage() {
    const params = useParams();
    const projectId = params.id as string;

    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);
    const [history, setHistory] = useState<AnalysisResult[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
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
                const res = await fetch(`/api/projects/${projectId}/analyses?type=system`);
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
        if (item.metadata?.prompt) {
            setPrompt(item.metadata.prompt);
        } else {
            setPrompt('');
        }
    };

    const handleNewAnalysis = () => {
        setSelectedId(null);
        setResult(null);
        setPrompt('');
    };

    const handleAnalyze = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Handle Analyze clicked. Project ID:', params.id);
        if (!prompt.trim()) return;

        setIsLoading(true);
        if (!selectedId) {
            setResult(null);
        }

        try {
            console.log('Sending request to /api/analyze/system...');

            const formData = new FormData();
            formData.append('projectId', params.id as string);
            formData.append('prompt', prompt);
            formData.append('gameName', projectName || '未知游戏'); // Send gameName
            if (selectedFile) {
                formData.append('file', selectedFile);
            }

            const response = await fetch('/api/analyze/system', {
                method: 'POST',
                body: formData, // Auto Content-Type
            });

            console.log('Response status:', response.status);
            const data = await response.json();

            if (data.error) {
                console.error('API returned error:', data.error);
                setResult(`### ⚠️ 分析失败\n\n**原因**：${data.error}\n\n请检查 API Key 配置或网络连接。`);
            } else {
                setResult(data.content);
                // Refresh history
                const res = await fetch(`/api/projects/${projectId}/analyses?type=system`);
                const newData = await res.json();
                if (newData && Array.isArray(newData)) {
                    setHistory(newData);
                    if (newData.length > 0) {
                        selectHistoryItem(newData[0]);
                    }
                }
            }
        } catch (error) {
            console.error('Frontend Fetch Error:', error);
            setResult(`### ⚠️ 请求发生错误\n\n可能是网络问题或服务未响应。`);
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
                const hRes = await fetch(`/api/projects/${projectId}/analyses?type=system`);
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
            {/* Sidebar */}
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

            {/* Main Content */}
            <div className="flex-1 p-8 h-full overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 h-full min-h-0">
                    {/* Left Column: Header + Input */}
                    <div className="space-y-6 flex flex-col overflow-y-auto pr-2 custom-scrollbar">
                        {/* Header moved inside left column */}
                        <div className="space-y-1 flex-shrink-0">
                            <h2 className="text-3xl font-bold tracking-tight">系统深度拆解</h2>
                            <p className="text-muted-foreground">
                                利用 AI 和网络搜索，深度拆解游戏系统、核心循环及机制。
                            </p>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="glass-card p-6 space-y-4"
                        >
                            <div className="flex items-center gap-2 text-primary font-medium mb-2">
                                <Sparkles size={18} />
                                分析输入
                            </div>

                            <form onSubmit={handleAnalyze} className="space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm text-muted-foreground">关注点 / 具体问题</label>
                                    <textarea
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        placeholder="例如：分析核心循环和经济系统..."
                                        className="w-full h-80 bg-secondary/30 border border-border rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-sm"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm text-muted-foreground">参考资料 (图片/视频/文档/表格)</label>
                                    <label
                                        className={`
                                            border border-dashed rounded-[20px] p-6 flex flex-col items-center justify-center text-center 
                                            transition-all duration-200 relative group select-none cursor-pointer outline-none
                                            ${selectedFile
                                                ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                                                : 'border-neutral-200 dark:border-white/10 hover:border-primary/30 hover:bg-secondary/20'}
                                        `}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            const file = e.dataTransfer.files?.[0];
                                            if (file) {
                                                if (file.size > 500 * 1024 * 1024) { // 500MB
                                                    alert('文件过大，请上传 500MB 以内的文件');
                                                    return;
                                                }
                                                setSelectedFile(file);
                                            }
                                        }}
                                        onDragOver={(e) => e.preventDefault()}
                                    >
                                        <input
                                            type="file"
                                            className="hidden"
                                            // accept attribute causes hang with TUN mode
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    if (file.size > 500 * 1024 * 1024) {
                                                        alert('文件过大，请上传 500MB 以内的文件');
                                                        return;
                                                    }
                                                    setSelectedFile(file);
                                                }
                                            }}
                                        />

                                        {selectedFile ? (
                                            <div className="flex flex-col items-center text-primary animate-in fade-in zoom-in duration-300">
                                                <div className="mb-2 p-2 rounded-full bg-primary/10">
                                                    <FileUp size={20} />
                                                </div>
                                                <span className="font-medium underline break-all max-w-[200px] truncate text-sm">{selectedFile.name}</span>
                                                <span className="text-xs text-muted-foreground mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
                                                <FileUp className="text-muted-foreground group-hover:text-primary mb-2 transition-colors" size={24} />
                                                <span className="text-xs text-muted-foreground">请直接拖拽文件到此处上传</span>
                                                <span className="text-[10px] text-muted-foreground/50 mt-1">（TUN模式下点击上传会卡顿）</span>
                                            </div>
                                        )}
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isLoading || !prompt.trim()}
                                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={18} />
                                            正在分析...
                                        </>
                                    ) : (
                                        <>
                                            <Send size={18} />
                                            {selectedId ? '重新生成' : '生成报告'}
                                        </>
                                    )}
                                </button>
                            </form>
                        </motion.div>

                        <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-sm text-blue-700 dark:text-blue-300">
                            <strong>提示：</strong> AI 将自动搜索最新的游戏数据来补充分析。
                        </div>
                    </div>

                    {/* Output Section - Now starts from top */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="glass-card flex flex-col h-full overflow-hidden" // Removed p-8 and overflow-y-auto
                    >
                        {isLoading ? (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-4 p-8"> {/* Added p-8 */}
                                <div className="relative w-16 h-16">
                                    <div className="absolute inset-0 border-t-2 border-primary rounded-full animate-spin"></div>
                                    <div className="absolute inset-2 border-t-2 border-purple-500 rounded-full animate-spin reverse-spin"></div>
                                </div>
                                <p className="animate-pulse text-sm">正在深度拆解游戏系统...</p>
                            </div>
                        ) : result ? (
                            <MarkdownRenderer
                                content={result}
                                className="h-full"
                                title={history.find(h => h.id === selectedId)?.metadata?.title || (selectedId ? "系统拆解报告" : undefined)}
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 p-8"> {/* Added p-8 */}
                                <LayoutDashboard size={48} className="mb-4" />
                                <p>分析结果将显示在这里</p>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
