export interface Project {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    description?: string;
    icon?: string;
    isPinned?: boolean;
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
