import { create } from 'zustand';

export type DialogType = 'info' | 'error' | 'alert' | 'confirm' | 'formula';

interface DialogOptions {
  title: string;
  message: string;
  type?: DialogType;
  defaultValue?: string;
  onConfirm?: (value?: string) => void;
  onCancel?: () => void;
}

interface DialogState {
  isOpen: boolean;
  options: DialogOptions | null;
  showDialog: (options: DialogOptions) => void;
  closeDialog: () => void;
}

export const useDialogStore = create<DialogState>((set) => ({
  isOpen: false,
  options: null,
  showDialog: (options) => set({ isOpen: true, options: { type: 'info', ...options } }),
  closeDialog: () => set({ isOpen: false, options: null }),
}));
