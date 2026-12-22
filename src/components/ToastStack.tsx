import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ToastMessage } from '../types/solar';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'error'
              ? AlertCircle
              : toast.type === 'success'
              ? CheckCircle2
              : Info;
          const borderStyle =
            toast.type === 'error'
              ? 'border-red-400/40 bg-[#1c0f16]/95 text-red-100'
              : toast.type === 'success'
              ? 'border-emerald-400/40 bg-[#0b1f1a]/95 text-emerald-100'
              : 'border-sky-400/40 bg-[#0c172e]/95 text-sky-100';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto rounded-xl border p-3.5 shadow-2xl flex items-start gap-2.5 ${borderStyle}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-semibold">{toast.title}</p>
                {toast.detail && (
                  <p className="mt-0.5 opacity-85 leading-relaxed">{toast.detail}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label={`Dismiss notification ${toast.title}`}
                className="p-1 rounded hover:bg-white/10 shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
