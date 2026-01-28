import fs from 'fs';
import path from 'path';
import { Project, AnalysisResult, AnalysisType } from '@/types';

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

export function addProject(name: string): Project {
    const projects = getProjects();
    const newProject: Project = {
        id: crypto.randomUUID(),
        name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    projects.push(newProject);
    saveProjects(projects);
    return newProject;
}

export function getProjectById(id: string): Project | undefined {
    const projects = getProjects();
    return projects.find((p) => p.id === id);
}

export function updateProject(id: string, updates: Partial<Project>): Project | undefined {
    const projects = getProjects();
    const index = projects.findIndex((p) => p.id === id);
    if (index === -1) return undefined;

    const updatedProject = { ...projects[index], ...updates, updatedAt: new Date().toISOString() };
    projects[index] = updatedProject;
    saveProjects(projects);
    return updatedProject;
}

export function deleteProject(id: string): boolean {
    const projects = getProjects();
    const filteredProjects = projects.filter((p) => p.id !== id);
    if (filteredProjects.length === projects.length) return false;

    saveProjects(filteredProjects);
    return true;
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
