import { useState, useEffect } from 'react';
import { useWhiteboardStore } from './store/useWhiteboardStore';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { MenuPage } from './components/MenuPage';
import { Dialog } from './components/Dialog';
import { ArrowLeft } from 'lucide-react';

function App() {
  const { whiteboard, undo, redo } = useWhiteboardStore();
  const [currentPage, setCurrentPage] = useState<'menu' | 'whiteboard'>('menu');

  useEffect(() => {
    if (currentPage !== 'whiteboard') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      
      if (isCtrl && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          redo();
        } else {
          e.preventDefault();
          undo();
        }
      } else if (isCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, undo, redo]);

  return (
    <div className="w-screen h-screen bg-[#f3f4f6] flex flex-col overflow-hidden font-sans">
      <Dialog />
      
      {currentPage === 'menu' ? (
        <MenuPage onOpenBoard={() => setCurrentPage('whiteboard')} />
      ) : (
        <>
          {/* AppBar style Header */}
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-center px-6 shrink-0 z-10 relative gap-3">
            <img src="/logo.svg" className="w-8 h-8" alt="Logo" />
            <input 
              className="text-xl font-medium text-slate-900 bg-transparent border-none outline-none text-center hover:bg-slate-50 focus:bg-slate-50 rounded px-2 py-1 transition-colors"
              value={whiteboard.title}
              onChange={(e) => useWhiteboardStore.getState().updateBoardTitle(e.target.value)}
              placeholder="Untitled Board"
            />
          </header>

          {/* Main Content */}
          <main className="flex-1 relative overflow-hidden">
            <Canvas />
            
            {/* Back Button (Floating Action Button style) */}
            <button 
              onClick={() => setCurrentPage('menu')}
              className="absolute top-5 left-5 w-10 h-10 bg-white rounded-full shadow-md flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-colors z-20"
              title="Back"
            >
              <ArrowLeft size={20} />
            </button>

            <Toolbar />
          </main>
        </>
      )}

      <footer className="fixed bottom-2 left-1/2 -translate-x-1/2 pointer-events-none">
        <span className="text-[10px] text-slate-400 font-mono">v0.3.1</span>
      </footer>
    </div>
  );
}

export default App;
