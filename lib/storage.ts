import fs from 'fs';
import path from 'path';
import { Project, AnalysisResult, AnalysisType, KnowledgeItem } from '@/types';

const DATA_DIR = path.join(process.cwd(), 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const ANALYSES_FILE = path.join(DATA_DIR, 'analyses.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Helper to read projects
export function getProjects(): Project[] {
    if (!fs.existsSync(PROJECTS_FILE)) {
        return [];
    }
    const fileContent = fs.readFileSync(PROJECTS_FILE, 'utf-8');
    try {
        return JSON.parse(fileContent);
    } catch (error) {
        return [];
    }
}

// Helper to save projects
export function saveProjects(projects: Project[]): void {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify(projects, null, 2));
}

// === Project Operations ===
export function createProject(name: string): Project {
    const projects = getProjects();
    const newProject: Project = {
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        knowledge: [], // Initialize empty
    };
    projects.push(newProject);
    saveProjects(projects);
    return newProject;
}

export function getProjectById(id: string): Project | undefined {
    const projects = getProjects();
    return projects.find((p) => p.id === id);
}

export function updateProject(id: string, updates: Partial<Project>): boolean {
    const projects = getProjects();
    const index = projects.findIndex((p) => p.id === id);
    if (index !== -1) {
        projects[index] = { ...projects[index], ...updates };
        saveProjects(projects);
        return true;
    }
    return false;
}

export function deleteProject(id: string): boolean {
    let projects = getProjects();
    const initialLength = projects.length;
    projects = projects.filter((p) => p.id !== id);
    if (projects.length < initialLength) {
        saveProjects(projects);
        return true;
    }
    return false;
}

// === Knowledge Base Operations ===

export function getProjectKnowledge(projectId: string): KnowledgeItem[] {
    const project = getProjectById(projectId);
    return project?.knowledge || [];
}

export function addKnowledge(projectId: string, item: Omit<KnowledgeItem, 'id' | 'createdAt' | 'updatedAt'>): KnowledgeItem {
    const projects = getProjects();
    const projectIndex = projects.findIndex((p: Project) => p.id === projectId);

    if (projectIndex === -1) throw new Error('Project not found');

    const newItem: KnowledgeItem = {
        ...item,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    if (!projects[projectIndex].knowledge) {
        projects[projectIndex].knowledge = [];
    }

    projects[projectIndex].knowledge!.push(newItem);
    saveProjects(projects);
    return newItem;
}

export function deleteKnowledge(projectId: string, knowledgeId: string): boolean {
    const projects = getProjects();
    const projectIndex = projects.findIndex((p: Project) => p.id === projectId);

    if (projectIndex === -1 || !projects[projectIndex].knowledge) return false;

    const initialLength = projects[projectIndex].knowledge!.length;
    projects[projectIndex].knowledge = projects[projectIndex].knowledge!.filter(k => k.id !== knowledgeId);

    if (projects[projectIndex].knowledge!.length < initialLength) {
        saveProjects(projects);
        return true;
    }
    return false;
}

export function updateKnowledge(projectId: string, knowledgeId: string, updates: Partial<KnowledgeItem>): KnowledgeItem | null {
    const projects = getProjects();
    const projectIndex = projects.findIndex((p: Project) => p.id === projectId);

    if (projectIndex === -1 || !projects[projectIndex].knowledge) return null;

    const kIndex = projects[projectIndex].knowledge!.findIndex(k => k.id === knowledgeId);
    if (kIndex === -1) return null;

    const updatedItem = {
        ...projects[projectIndex].knowledge![kIndex],
        ...updates,
        updatedAt: new Date().toISOString()
    };

    projects[projectIndex].knowledge![kIndex] = updatedItem;
    saveProjects(projects);
    return updatedItem;
}

// --- Analysis Storage ---

// Helper to read analyses
export function getAnalyses(): AnalysisResult[] {
    if (!fs.existsSync(ANALYSES_FILE)) {
        return [];
    }
    const fileContent = fs.readFileSync(ANALYSES_FILE, 'utf-8');
    try {
        return JSON.parse(fileContent);
    } catch (error) {
        return [];
    }
}

// Helper to save analyses
export function saveAnalyses(analyses: AnalysisResult[]): void {
    fs.writeFileSync(ANALYSES_FILE, JSON.stringify(analyses, null, 2));
}

export function saveAnalysis(result: Omit<AnalysisResult, 'id' | 'createdAt'>): AnalysisResult {
    const analyses = getAnalyses();
    const newAnalysis: AnalysisResult = {
        ...result,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
    };
    analyses.push(newAnalysis);
    saveAnalyses(analyses);
    return newAnalysis;
}

export function getAnalysesByProject(projectId: string, type?: AnalysisType): AnalysisResult[] {
    const analyses = getAnalyses();
    return analyses
        .filter((a) => a.projectId === projectId && (!type || a.type === type))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // Latest first
}

export function deleteAnalysis(id: string): boolean {
    const analyses = getAnalyses();
    const filteredAnalyses = analyses.filter((a) => a.id !== id);
    if (filteredAnalyses.length === analyses.length) return false;

    saveAnalyses(filteredAnalyses);
    return true;
}
