'use client';

import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Plus, MessageSquare, Clock, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AnalysisResult } from '@/types';
import { motion } from 'framer-motion';

interface HistoryListProps {
    history: AnalysisResult[];
    selectedId: string | null;
    onSelect: (item: AnalysisResult) => void;
    onNew: () => void;
    onDelete?: (item: AnalysisResult) => void; // New prop
    className?: string; // Allow custom styling
}

export function HistoryList({ history, selectedId, onSelect, onNew, onDelete, className }: HistoryListProps) {
    return (
        <div className={cn("flex flex-col h-full bg-transparent px-3", className)}> {/* Increased padding for better breathing room */}
            <div className="pb-4 pt-4 px-1">
                <button
                    onClick={onNew}
                    className="w-full flex items-center justify-center gap-2 bg-white text-blue-600 hover:bg-blue-50 font-medium py-3 rounded-xl transition-all shadow-sm hover:shadow active:scale-95 text-sm border border-black/5" // Softer 'New' button: White with Blue text
                >
                    <Plus size={18} />
                    <span>New Analysis</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar px-1 pb-4">
                {history.length === 0 ? (
                    <div className="text-center text-muted-foreground py-12 text-sm">
                        <Clock className="w-8 h-8 mx-auto mb-3 opacity-30" />
                        <span className="opacity-70">No history yet</span>
                    </div>
                ) : (
                    history.map((item) => (
                        <motion.div
                            key={item.id}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onClick={() => onSelect(item)}
                            className={cn(
                                "group flex flex-col gap-1.5 px-4 py-3.5 rounded-xl cursor-pointer transition-all relative border",
                                selectedId === item.id
                                    ? "bg-white border-transparent shadow-sm z-10" // Active: White Card (iOS Sidebar Style)
                                    : "bg-transparent border-transparent hover:bg-white/40 text-muted-foreground hover:text-foreground" // Inactive: Transparent
                            )}
                        >
                            <div className="flex items-start justify-between gap-2 z-10 relative">
                                <h4 className={cn(
                                    "text-[14px] font-medium break-words leading-snug w-full", // Removed line-clamp, added w-full
                                    selectedId === item.id ? "text-foreground" : "text-foreground/80" // Standard color for active
                                )}>
                                    {getHistoryTitle(item)}
                                </h4>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] z-10 relative mt-1 text-muted-foreground/70">
                                <span>
                                    {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: zhCN })}
                                </span>
                            </div>

                            {/* Delete Button - Only visible on hover/active */}
                            {onDelete && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm('确定要删除这条记录吗？')) {
                                            onDelete(item);
                                        }
                                    }}
                                    className="absolute right-2 bottom-2 p-1.5 rounded-full text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                                    title="删除"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </motion.div>
                    ))
                )}
            </div>
        </div>
    );
}

function getHistoryTitle(item: AnalysisResult): string {
    // 1. Metadata Title (AI Generated - New Logic)
    if (item.metadata?.title) return item.metadata.title;

    // 2. Try to extract H1 from markdown content
    if (item.content) {
        const titleMatch = item.content.match(/^#Title:\s*(.+)$/m);
        if (titleMatch) return titleMatch[1].trim();

        const h1Match = item.content.match(/^#\s+(.+)$/m);
        if (h1Match && h1Match[1]) {
            return h1Match[1].replace(/\*\*/g, '').trim();
        }

        const bracketMatch = item.content.match(/^(《.+》.+)$/m);
        if (bracketMatch) return bracketMatch[1].replace(/\*\*/g, '').trim();
    }

    // 3. Smart Fallback for Legacy Prompts
    if (item.metadata?.prompt) {
        const prompt = item.metadata.prompt;
        // Try to extract Game Name: 《GameName》
        const gameNameMatch = prompt.match(/《(.+?)》/);
        if (gameNameMatch) {
            return `${gameNameMatch[1]} 系统拆解`; // Clean Legacy Title
        }

        // If no game name but long prompt, truncate gracefully
        return prompt.length > 20 ? prompt.slice(0, 20) + '...' : prompt;
    }

    if (item.metadata?.fileName) return item.metadata.fileName;

    return '分析报告';
}
