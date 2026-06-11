import React from 'react';
import { Pencil, Eraser, Type, MousePointer2, Undo2, Redo2, Save, Sigma } from 'lucide-react';
import { useWhiteboardStore } from '../store/useWhiteboardStore';
import type { ToolType } from '../store/useWhiteboardStore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Toolbar: React.FC = () => {
  const { 
    activeTool, 
    setTool, 
    undo, 
    redo, 
    undoStack, 
    redoStack,
    color,
    setColor,
    strokeWidth,
    setStrokeWidth
  } = useWhiteboardStore();

  const tools: { type: ToolType; icon: React.ReactNode; label: string }[] = [
    { type: 'pen', icon: <Pencil size={20} />, label: 'Pen' },
    { type: 'eraser', icon: <Eraser size={20} />, label: 'Eraser' },
    { type: 'text', icon: <Type size={20} />, label: 'Text' },
    { type: 'formula', icon: <Sigma size={20} />, label: 'Formula (LaTeX)' },
    { type: 'select', icon: <MousePointer2 size={20} />, label: 'Select' },
  ];

  const colors = [
    '#000000', '#ef4444', '#22c55e', '#3b82f6', '#eab308', '#a855f7'
  ];

  const isEraser = activeTool === 'eraser';
  const minSize = 2;
  const maxSize = isEraser ? 20 : 25;

  return (
    <div className="fixed bottom-[30px] left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white border-none px-4 py-2 rounded-[30px] shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)] z-20">
      <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
        {tools.map((tool) => (
          <button
            key={tool.type}
            onClick={() => setTool(tool.type)}
            className={cn(
              "p-2 rounded-full transition-all duration-200",
              activeTool === tool.type 
                ? "bg-blue-100 text-blue-600" 
                : "text-slate-600 hover:bg-slate-100"
            )}
            title={tool.label}
          >
            {tool.icon}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 pr-2 border-r border-slate-200">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={cn(
              "w-5 h-5 rounded-full border border-slate-300 transition-transform duration-200 hover:scale-110",
              color === c && "ring-2 ring-blue-500 ring-offset-2"
            )}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>

      <div className="flex items-center gap-2 pr-2 border-r border-slate-200">
        <input 
          type="range" 
          min={minSize} 
          max={maxSize} 
          value={Math.min(maxSize, Math.max(minSize, strokeWidth))} 
          onChange={(e) => setStrokeWidth(parseInt(e.target.value))}
          className="w-20 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
          title="Size"
        />
        <span className="text-[10px] font-mono text-slate-500 w-4">{strokeWidth}</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          className="p-2 rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={20} />
        </button>
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          className="p-2 rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={20} />
        </button>
        <div className="w-[1px] h-6 bg-slate-200 mx-1" />
        <button
          className="p-2 rounded-full text-slate-600 hover:bg-slate-100"
          title="Save Board"
        >
          <Save size={20} />
        </button>
      </div>
    </div>
  );
};
