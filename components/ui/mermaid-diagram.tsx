'use client';

import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { cn } from '@/lib/utils';
import { Download, Copy, Check } from 'lucide-react';

mermaid.initialize({
    startOnLoad: false,
    theme: 'dark',
    securityLevel: 'loose',
});

interface MermaidDiagramProps {
    chart: string;
    className?: string;
}

export function MermaidDiagram({ chart, className }: MermaidDiagramProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [svg, setSvg] = useState('');
    const [isError, setIsError] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (chart && ref.current) {
            const renderChart = async () => {
                try {
                    // Remove markdown code block syntax
                    let sanitizedChart = chart.replace(/```mermaid\s*|```/g, '').trim();

                    // Sanitize node labels - Rhombus {}
                    sanitizedChart = sanitizedChart.replace(
                        /([A-Za-z0-9_]+)\s*\{\s*(?!["])([^}\n]+?)(?<!["])\s*\}/g,
                        '$1{"$2"}'
                    );
                    // Sanitize node labels - Rectangle []
                    sanitizedChart = sanitizedChart.replace(
                        /([A-Za-z0-9_]+)\s*\[\s*(?!["])([^\]\n]+?)(?<!["])\s*\]/g,
                        '$1["$2"]'
                    );
                    // Sanitize node labels - Rounded Rect ()
                    sanitizedChart = sanitizedChart.replace(
                        /([A-Za-z0-9_]+)\s*\(\s*(?!["])([^)\n]+?)(?<!["])\s*\)/g,
                        '$1("$2")'
                    );

                    // Generate ID
                    const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
                    const { svg } = await mermaid.render(id, sanitizedChart);
                    setSvg(svg);
                    setIsError(false);
                } catch (error) {
                    console.error('Mermaid render error:', error);
                    setIsError(true);
                }
            };
            renderChart();
        }
    }, [chart]);

    const handleCopy = () => {
        navigator.clipboard.writeText(chart);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = () => {
        if (!svg) return;
        const blob = new Blob([svg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chart-${Date.now()}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    if (isError) {
        return (
            <div className={cn("p-4 border border-destructive/50 rounded-lg text-destructive text-sm bg-destructive/10", className)}>
                Failed to render diagram
            </div>
        );
    }

    return (
        <div className={cn("relative group w-full bg-secondary/30 rounded-xl overflow-hidden print:bg-transparent print:border print:border-neutral-200", className)}>
            <div
                ref={ref}
                className="w-[50%] mx-auto overflow-x-auto p-6 flex justify-center min-h-[100px]"
                dangerouslySetInnerHTML={{ __html: svg }}
            />

            {/* Hover Actions - Hidden in Print */}
            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm rounded-lg border border-border/50 p-1 shadow-sm print:hidden">
                <button
                    onClick={handleCopy}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md"
                    title="复制 Mermaid 代码"
                >
                    {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </button>
                <button
                    onClick={handleDownload}
                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md"
                    title="下载 SVG 图片"
                >
                    <Download size={14} />
                </button>
            </div>
        </div>
    );
}
