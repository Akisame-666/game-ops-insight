import Link from 'next/link';
import { SettingsButton } from '@/components/settings-button';
import {
    LayoutDashboard,
    Gamepad2,
    Megaphone,
    Settings,
    ChevronLeft,
    Book
} from 'lucide-react';
import { getProjectById } from '@/lib/storage';

export default async function ProjectLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ id: string }>;
}) {
    const resolvedParams = await params;
    const project = getProjectById(resolvedParams.id);

    if (!project) {
        return (
            <div className="min-h-screen flex items-center justify-center text-muted-foreground">
                Project not found
            </div>
        );
    }

    const navItems = [
        { name: '系统深度拆解', href: `/projects/${resolvedParams.id}/system`, icon: LayoutDashboard },
        { name: '入局体验分析 (FTUE)', href: `/projects/${resolvedParams.id}/ftue`, icon: Gamepad2 },
        { name: '买量素材分析 (UA)', href: `/projects/${resolvedParams.id}/ua`, icon: Megaphone },
        { name: '项目知识库 (Knowledge)', href: `/projects/${resolvedParams.id}/knowledge`, icon: Book },
    ];

    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 border-r border-border bg-card/50 flex flex-col p-4">
                <div className="mb-8">
                    <Link href="/" className="flex items-center text-sm text-muted-foreground hover:text-primary mb-4 transition-colors">
                        <ChevronLeft size={16} />
                        返回项目列表
                    </Link>
                    <h1 className="text-xl font-bold truncate" title={project.name}>{project.name}</h1>
                    <p className="text-xs text-muted-foreground">游戏运营洞察看板</p>
                </div>

                <nav className="flex-1 space-y-2">
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-primary transition-all"
                        >
                            <item.icon size={18} />
                            {item.name}
                        </Link>
                    ))}
                </nav>

                <div className="mt-auto pt-4 border-t border-border">
                    <SettingsButton />
                    <div className="px-3 py-1 text-[10px] text-muted-foreground/50 text-center">
                        Game Ops Insight v2.0
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden bg-background/50 relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 pointer-events-none" />
                <div className="relative z-10 flex-1 flex flex-col min-h-0">
                    {children}
                </div>
            </main>
        </div>
    );
}
