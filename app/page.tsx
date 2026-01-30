'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Pin, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Project } from '@/types';
import { cn } from '@/lib/utils';

export default function Home() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        const sorted = data.sort((a: Project, b: Project) => {
          if (a.isPinned === b.isPinned) {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          }
          return a.isPinned ? -1 : 1;
        });
        setProjects(sorted);
      }
    } catch (error) {
      console.error('Failed to fetch projects', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePin = async (e: React.MouseEvent, id: string, isPinned: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned })
      });
      if (res.ok) fetchProjects();
    } catch (error) {
      console.error('Failed to update project', error);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('确定要删除这个项目吗？所有分析记录也将被删除。')) return;

    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) fetchProjects();
    } catch (error) {
      console.error('Failed to delete project', error);
    }
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName }),
      });

      if (res.ok) {
        setNewProjectName('');
        fetchProjects();
      }
    } catch (error) {
      console.error('Failed to create project', error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground p-8 md:p-24 relative overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-blue-500/10 to-transparent pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10">
        <header className="mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold tracking-tight mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600"
          >
            Game Ops Insight
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground text-xl max-w-2xl"
          >
            AI 驱动的游戏运营拆解、分析与洞察助手。
          </motion.p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-[350px_1fr] gap-12">
          {/* Create Project Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6 h-fit"
          >
            <h2 className="text-xl font-semibold mb-4">开始新项目</h2>
            <form onSubmit={createProject} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">游戏名称</label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="例如：原神"
                  className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={isCreating || !newProjectName.trim()}
                className="w-full bg-primary text-primary-foreground font-medium py-3 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isCreating ? '创建中...' : (
                  <>
                    <Plus size={18} />
                    创建项目
                  </>
                )}
              </button>
            </form>
          </motion.div>

          {/* Project List */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center justify-between">
              项目列表
              <span className="text-sm font-normal text-muted-foreground">{projects.length} 个项目</span>
            </h2>

            {loading ? (
              <div className="flex items-center justify-center h-40 text-muted-foreground">加载中...</div>
            ) : projects.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-border rounded-xl text-muted-foreground">
                暂无项目，请先创建一个。
              </div>
            ) : (
              <div className="grid gap-4">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    onClick={() => router.push(`/projects/${project.id}/system`)}
                    className="group glass border border-border/50 hover:border-primary/50 rounded-xl transition-all hover:bg-secondary/30 relative overflow-hidden cursor-pointer"
                  >
                    <div className="block p-5 w-full h-full">
                      <div className="flex items-center justify-between pr-24">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-medium group-hover:text-primary transition-colors">{project.name}</h3>
                            {project.isPinned && <Pin size={14} className="text-primary fill-primary" />}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            创建于 {new Date(project.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background/50 backdrop-blur-sm rounded-full p-1 border border-border/50 shadow-sm">
                      <button
                        onClick={(e) => handlePin(e, project.id, !project.isPinned)}
                        className={cn("p-2 rounded-full hover:bg-secondary transition-colors", project.isPinned ? "text-primary" : "text-muted-foreground hover:text-primary")}
                        title={project.isPinned ? "取消置顶" : "置顶项目"}
                      >
                        <Pin size={16} className={cn(project.isPinned && "fill-primary")} />
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, project.id)}
                        className="p-2 rounded-full hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                        title="删除项目"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </main>
  );
}
