export type KnowledgeType = 'text' | 'image' | 'link' | 'file';
export type KnowledgeCategory = 'lore' | 'character' | 'wiki' | 'ui' | 'scene' | 'marketing' | 'report' | 'reference' | 'other';

export interface KnowledgeItem {
    id: string;
    type: KnowledgeType;
    title: string;
    content: string; // Text content or File URL/Path
    category: KnowledgeCategory;
    tags: string[]; // e.g. "Early Game", "Version 1.2"
    originalUrl?: string; // For links or source files
    createdAt: string;
    updatedAt: string;
}

export interface Project {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    description?: string;
    icon?: string;
    isPinned?: boolean;
    knowledge?: KnowledgeItem[];
}

export type AnalysisType = 'system' | 'ftue' | 'ua';

export interface AnalysisResult {
    id: string;
    projectId: string;
    type: AnalysisType;
    content: string; // Markdown content
    images?: string[];
    createdAt: string;
    metadata?: Record<string, any>;
}
