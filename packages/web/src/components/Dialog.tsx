import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle, X, Sigma, Clock } from 'lucide-react';
import { useDialogStore, type DialogType } from '../store/useDialogStore';
import { useWhiteboardStore } from '../store/useWhiteboardStore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface DialogOptions {
  title: string;
  message: string;
  type?: DialogType;
  defaultValue?: string;
  onConfirm?: (value?: string) => void;
  onCancel?: () => void;
}

export const Dialog: React.FC = () => {
  const { isOpen, options, closeDialog } = useDialogStore();

  if (!isOpen || !options) return null;

  return <DialogContent options={options as DialogOptions} closeDialog={closeDialog} />;
};

const DialogContent: React.FC<{ options: DialogOptions, closeDialog: () => void }> = ({ options, closeDialog }) => {
  const [inputValue, setInputValue] = useState(options.defaultValue || '');
  const { recentFormulas } = useWhiteboardStore();
  const { title, message, type = 'info', onConfirm, onCancel } = options;

  const handleConfirm = () => {
    onConfirm?.(type === 'formula' ? inputValue : undefined);
    closeDialog();
  };

  const handleCancel = () => {
    onCancel?.();
    closeDialog();
  };

  const icons: Record<DialogType, React.ReactNode> = {
    info: <Info className="text-blue-500" size={24} />,
    error: <XCircle className="text-red-500" size={24} />,
    alert: <AlertCircle className="text-amber-500" size={24} />,
    confirm: <CheckCircle2 className="text-green-500" size={24} />,
    formula: <Sigma className="text-purple-500" size={24} />,
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            {icons[type]}
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          </div>
          <button 
            onClick={handleCancel}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <p className="text-slate-600 leading-relaxed">{message}</p>
          
          {type === 'formula' && (
            <>
              <textarea
                autoFocus
                className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none font-mono text-sm resize-none"
                placeholder="\sqrt{x^2 + y^2}"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleConfirm();
                  }
                }}
              />
              
              {recentFormulas.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <Clock size={14} />
                    <span>Recent Formulas</span>
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {recentFormulas.map((f, i) => (
                      <button
                        key={i}
                        onClick={() => setInputValue(f)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-lg transition-colors font-mono max-w-full truncate"
                        title={f}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 p-4 bg-slate-50">
          {(type === 'confirm' || type === 'formula') ? (
            <>
              <button
                onClick={handleCancel}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-full hover:bg-blue-700 transition-all shadow-md active:scale-95"
              >
                {type === 'formula' ? 'Insert Formula' : 'Confirm'}
              </button>
            </>
          ) : (
            <button
              onClick={handleConfirm}
              className={cn(
                "px-6 py-2 text-white text-sm font-medium rounded-full transition-all shadow-md active:scale-95",
                type === 'error' ? "bg-red-600 hover:bg-red-700" :
                type === 'alert' ? "bg-amber-600 hover:bg-amber-700" :
                "bg-blue-600 hover:bg-blue-700"
              )}
            >
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
