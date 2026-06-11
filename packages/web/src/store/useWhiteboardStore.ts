import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Whiteboard, BoardObject } from '../types/whiteboard';

export type ToolType = 'pen' | 'eraser' | 'text' | 'select' | 'formula';

interface WhiteboardState {
  boards: Whiteboard[];
  whiteboard: Whiteboard;
  selectedObjectIds: string[];
  undoStack: Whiteboard[];
  redoStack: Whiteboard[];
  recentFormulas: string[];
  
  // Tool state
  activeTool: ToolType;
  color: string;
  strokeWidth: number;

  // Actions
  setWhiteboard: (board: Whiteboard) => void;
  addBoard: (board: Whiteboard) => void;
  addObjects: (objs: BoardObject[], shouldUndo?: boolean) => void;
  removeBoard: (id: string) => void;
  cleanTemporaryBoards: () => void;
  updateBoardTitle: (title: string) => void;
  addObject: (obj: BoardObject, shouldUndo?: boolean) => void;
  updateObject: (id: string, updates: Partial<BoardObject>, shouldUndo?: boolean) => void;
  updateObjects: (ids: string[], updates: (obj: BoardObject) => Partial<BoardObject>, shouldUndo?: boolean) => void;
  replaceObjects: (replacements: Map<string, BoardObject[]>, shouldUndo?: boolean) => void;
  removeObject: (id: string, shouldUndo?: boolean) => void;
  removeObjects: (ids: string[], shouldUndo?: boolean) => void;
  undo: () => void;
  redo: () => void;
  pushUndo: () => void;
  setTool: (tool: ToolType) => void;
  setColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  selectObject: (id: string | null, multi?: boolean) => void;
  setSelectedObjectIds: (ids: string[]) => void;
  addRecentFormula: (latex: string) => void;
}

export const useWhiteboardStore = create<WhiteboardState>()(
  persist(
    (set, get) => ({
      boards: [],
      whiteboard: {
        id: '',
        title: '',
        objects: [],
      },
      selectedObjectIds: [],
      undoStack: [],
      redoStack: [],
      recentFormulas: [],
      activeTool: 'pen',
      color: '#000000',
      strokeWidth: 3,

      setWhiteboard: (board) => set({ whiteboard: board, undoStack: [], redoStack: [], selectedObjectIds: [] }),

      addBoard: (board) => set((state) => ({ boards: [...state.boards, board] })),

      addObjects: (objs, shouldUndo = true) => {
        const { whiteboard, undoStack } = get();
        const newBoard = {
          ...whiteboard,
          objects: [...whiteboard.objects, ...objs],
        };
        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      removeBoard: (id) => set((state) => ({ 
        boards: state.boards.filter((b) => b.id !== id) 
      })),

      cleanTemporaryBoards: () => set((state) => ({
        boards: state.boards.filter((b) => b.title !== 'Untitled Board')
      })),

      updateBoardTitle: (title) => {
        const { whiteboard } = get();
        const newBoard = { ...whiteboard, title };
        set((state) => ({
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      addObject: (obj, shouldUndo = true) => {
        const { whiteboard, undoStack } = get();
        const newBoard = {
          ...whiteboard,
          objects: [...whiteboard.objects, obj],
        };
        
        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      updateObject: (id, updates, shouldUndo = true) => {
        const { whiteboard, undoStack } = get();
        const newObjects = whiteboard.objects.map(obj => 
          obj.id === id ? { ...obj, ...updates } as BoardObject : obj
        );

        const newBoard = {
          ...whiteboard,
          objects: newObjects,
        };

        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      updateObjects: (ids, updateFn, shouldUndo = true) => {
        const { whiteboard, undoStack } = get();
        const newObjects = whiteboard.objects.map(obj => 
          ids.includes(obj.id) ? { ...obj, ...updateFn(obj) } as BoardObject : obj
        );

        const newBoard = {
          ...whiteboard,
          objects: newObjects,
        };

        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      replaceObjects: (replacements, shouldUndo = true) => {
        const { whiteboard, undoStack } = get();
        const newObjects = [...whiteboard.objects];
        
        replacements.forEach((added, idToRemove) => {
          const index = newObjects.findIndex(o => o.id === idToRemove);
          if (index !== -1) {
            newObjects.splice(index, 1, ...added);
          }
        });

        const newBoard = {
          ...whiteboard,
          objects: newObjects,
        };

        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      removeObject: (id, shouldUndo = true) => {
        const { whiteboard, undoStack, selectedObjectIds } = get();
        const newSelected = selectedObjectIds.filter(sid => sid !== id);
        
        const newBoard = {
          ...whiteboard,
          objects: whiteboard.objects.filter(o => o.id !== id),
        };

        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          selectedObjectIds: newSelected,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      removeObjects: (ids, shouldUndo = true) => {
        const { whiteboard, undoStack, selectedObjectIds } = get();
        const newSelected = selectedObjectIds.filter(sid => !ids.includes(sid));
        
        const newBoard = {
          ...whiteboard,
          objects: whiteboard.objects.filter(o => !ids.includes(o.id)),
        };

        set((state) => ({
          undoStack: shouldUndo ? [...undoStack, JSON.parse(JSON.stringify(whiteboard))] : undoStack,
          redoStack: shouldUndo ? [] : state.redoStack,
          whiteboard: newBoard,
          selectedObjectIds: newSelected,
          boards: state.boards.map(b => b.id === whiteboard.id ? newBoard : b)
        }));
      },

      undo: () => {
        const { whiteboard, undoStack, redoStack } = get();
        if (undoStack.length === 0) return;

        const previous = undoStack[undoStack.length - 1];
        const newUndoStack = undoStack.slice(0, -1);

        set((state) => ({
          whiteboard: previous,
          undoStack: newUndoStack,
          redoStack: [...redoStack, JSON.parse(JSON.stringify(whiteboard))],
          selectedObjectIds: [],
          boards: state.boards.map(b => b.id === whiteboard.id ? previous : b)
        }));
      },

      redo: () => {
        const { whiteboard, undoStack, redoStack } = get();
        if (redoStack.length === 0) return;

        const next = redoStack[redoStack.length - 1];
        const newRedoStack = redoStack.slice(0, -1);

        set((state) => ({
          whiteboard: next,
          undoStack: [...undoStack, JSON.parse(JSON.stringify(whiteboard))],
          redoStack: newRedoStack,
          selectedObjectIds: [],
          boards: state.boards.map(b => b.id === whiteboard.id ? next : b)
        }));
      },

      pushUndo: () => {
        const { whiteboard, undoStack } = get();
        set({
          undoStack: [...undoStack, JSON.parse(JSON.stringify(whiteboard))],
          redoStack: [],
        });
      },

      setTool: (tool) => {
        let width = get().strokeWidth;
        if (tool === 'pen') {
          width = Math.min(25, Math.max(2, width));
        } else if (tool === 'eraser') {
          width = Math.min(20, Math.max(5, width));
        }
        set({ activeTool: tool, strokeWidth: width, selectedObjectIds: [] });
      },
      setColor: (color) => set({ color }),
      setStrokeWidth: (strokeWidth) => set({ strokeWidth }),

      selectObject: (id, multi = false) => {
        const { selectedObjectIds } = get();
        if (id === null) {
          set({ selectedObjectIds: [] });
          return;
        }

        let newIds: string[];
        if (multi) {
          if (selectedObjectIds.includes(id)) {
            newIds = selectedObjectIds.filter(sid => sid !== id);
          } else {
            newIds = [...selectedObjectIds, id];
          }
        } else {
          newIds = [id];
        }
        set({ selectedObjectIds: newIds });
      },

      setSelectedObjectIds: (ids) => set({ selectedObjectIds: ids }),

      addRecentFormula: (latex) => set((state) => {
        const filtered = state.recentFormulas.filter(f => f !== latex);
        return {
          recentFormulas: [latex, ...filtered].slice(0, 10)
        };
      }),
    }),
    {
      name: 'whiteboard-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        boards: state.boards,
        whiteboard: state.whiteboard,
        activeTool: state.activeTool,
        color: state.color,
        strokeWidth: state.strokeWidth,
        recentFormulas: state.recentFormulas,
      }),
    }
  )
);
