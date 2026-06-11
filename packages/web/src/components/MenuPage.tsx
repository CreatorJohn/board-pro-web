import React from 'react';
import { Plus, Trash2, ChevronRight } from 'lucide-react';
import { useWhiteboardStore } from '../store/useWhiteboardStore';
import { useDialogStore } from '../store/useDialogStore';
import { v4 as uuidv4 } from 'uuid';
import type { Whiteboard } from '../types/whiteboard';

interface MenuPageProps {
  onOpenBoard: () => void;
}

export const MenuPage: React.FC<MenuPageProps> = ({ onOpenBoard }) => {
  const { boards, setWhiteboard, addBoard, removeBoard, cleanTemporaryBoards } = useWhiteboardStore();
  const { showDialog } = useDialogStore();
  
  React.useEffect(() => {
    cleanTemporaryBoards();
  }, [cleanTemporaryBoards]);

  const handleCreateNew = () => {
    const newBoard: Whiteboard = {
      id: uuidv4(),
      title: 'Untitled Board',
      objects: [],
    };
    addBoard(newBoard);
    setWhiteboard(newBoard);
    onOpenBoard();
  };

  const handleOpenBoard = (board: Whiteboard) => {
    setWhiteboard(board);
    onOpenBoard();
  };

  const handleDeleteBoard = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    showDialog({
      title: 'Delete Board',
      message: 'Are you sure you want to delete this board? This action cannot be undone.',
      type: 'confirm',
      onConfirm: () => removeBoard(id)
    });
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#f3f4f6]">
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-center px-6 shrink-0 shadow-sm z-10 gap-3">
        <img src="/logo.svg" className="w-8 h-8" alt="Logo" />
        <h1 className="text-xl font-medium text-slate-900">My Whiteboards</h1>
      </header>

      <div className="flex-1 overflow-y-auto flex flex-col items-center p-6">
        <div className="w-full max-w-[600px] flex flex-col items-center gap-6">
          <button
            onClick={handleCreateNew}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-full shadow-md hover:bg-blue-700 transition-all hover:shadow-lg active:scale-95"
          >
            <Plus size={20} />
            <span className="font-medium">New Board</span>
          </button>

          <div className="w-full bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {boards.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No boards yet</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {boards.map((board) => (
                  <div 
                    key={board.id}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors cursor-pointer group"
                    onClick={() => handleOpenBoard(board)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                        <ChevronRight size={20} />
                      </div>
                      <span className="font-medium text-slate-700">{board.title}</span>
                    </div>
                    <button 
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      onClick={(e) => handleDeleteBoard(e, board.id)}
                      title="Delete Board"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
