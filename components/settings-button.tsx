'use client';

import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Settings, X, Moon, Sun, Monitor, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function SettingsButton() {
    const [isOpen, setIsOpen] = useState(false);
    const [apiKey, setApiKey] = useState('');
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Load API Key and handle hydration
    useEffect(() => {
        setMounted(true);
        const storedKey = localStorage.getItem('gemini_api_key');
        if (storedKey) setApiKey(storedKey);
    }, []);

    const handleSave = () => {
        if (apiKey.trim()) {
            localStorage.setItem('gemini_api_key', apiKey.trim());
        } else {
            localStorage.removeItem('gemini_api_key');
        }
        setIsOpen(false);
        // Ideally show a toast here
    };

    if (!mounted) {
        return (
            <button className="flex items-center gap-2 px-3 py-2 w-full text-sm text-muted-foreground hover:bg-secondary hover:text-primary rounded-lg transition-colors text-left opacity-50 cursor-wait">
                <Settings size={16} />
                设置与偏好
            </button>
        )
    }

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="flex items-center gap-2 px-3 py-2 w-full text-sm text-muted-foreground hover:bg-secondary hover:text-primary rounded-lg transition-colors text-left"
            >
                <Settings size={16} />
                设置与偏好
            </button>

            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
                        >
                            <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <Settings size={18} />
                                    设置
                                </h3>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1 hover:bg-muted rounded-full transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-6 space-y-6">
                                <div className="space-y-3">
                                    <label className="text-sm font-medium text-muted-foreground">界面主题</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            onClick={() => setTheme('dark')}
                                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${theme === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-transparent bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                                        >
                                            <Moon size={20} />
                                            <span className="text-xs">深色</span>
                                        </button>
                                        <button
                                            onClick={() => setTheme('light')}
                                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-transparent bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                                        >
                                            <Sun size={20} />
                                            <span className="text-xs">浅色</span>
                                        </button>
                                        <button
                                            onClick={() => setTheme('system')}
                                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-lg border-2 transition-all ${theme === 'system' ? 'border-primary bg-primary/5 text-primary' : 'border-transparent bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
                                        >
                                            <Monitor size={20} />
                                            <span className="text-xs">跟随系统</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-sm font-medium text-muted-foreground">Gemini API Key (可选)</label>
                                    <input
                                        type="password"
                                        placeholder="使用默认环境变量"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        className="w-full bg-secondary/30 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                                    />
                                    <p className="text-[10px] text-muted-foreground">
                                        如果在环境变量中已配置，此处无需填写。
                                    </p>
                                </div>
                            </div>

                            <div className="p-4 border-t border-border bg-muted/30 flex justify-end">
                                <button
                                    onClick={handleSave}
                                    className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                                >
                                    <Save size={16} />
                                    保存更改
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
