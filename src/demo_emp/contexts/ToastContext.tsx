import React, { useCallback, useState, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
type ToastType = 'success' | 'error' | 'info';
interface Toast {
  id: string;
  message: string;
  type: ToastType;
}
interface ToastContextType {
  push: (message: string, type?: ToastType) => void;
}
const ToastContext = createContext<ToastContextType | null>(null);
export function ToastProvider({ children }: {children: React.ReactNode;}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [
    ...prev,
    {
      id,
      message,
      type
    }]
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);
  return (
    <ToastContext.Provider
      value={{
        push
      }}>
      
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) =>
          <motion.div
            key={t.id}
            initial={{
              opacity: 0,
              y: 20,
              scale: 0.9
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1
            }}
            exit={{
              opacity: 0,
              scale: 0.9,
              transition: {
                duration: 0.2
              }
            }}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-raise border bg-white ${t.type === 'success' ? 'border-emerald-200' : t.type === 'error' ? 'border-red-200' : 'border-ink-200'}`}>
            
              {t.type === 'success' &&
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            }
              {t.type === 'error' &&
            <AlertCircle className="w-5 h-5 text-red-600" />
            }
              {t.type === 'info' && <Info className="w-5 h-5 text-ink-600" />}
              <span className="text-sm font-semibold text-ink-900">
                {t.message}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>);

}
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}