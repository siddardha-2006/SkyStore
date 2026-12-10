import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { removeToast } from '../../store/slices/toastSlice';

function ToastItem({ toast }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 3600);
    return () => clearTimeout(timer);
  }, [toast.id, dispatch]);

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-sky-success shrink-0" />,
    error: <AlertCircle className="h-4 w-4 text-sky-error shrink-0" />,
    info: <Info className="h-4 w-4 text-sky-glow shrink-0" />,
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      className="flex items-center gap-3 rounded-xl border border-sky-border bg-sky-card px-4 py-3 shadow-card min-w-[260px] max-w-sm"
    >
      {icons[toast.type] || icons.info}
      <p className="text-sm text-sky-text flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={() => dispatch(removeToast(toast.id))}
        aria-label="Dismiss notification"
        className="text-sky-muted hover:text-sky-text"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
}

export default function ToastContainer() {
  const items = useSelector((state) => state.toast.items);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
      <AnimatePresence>
        {items.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
