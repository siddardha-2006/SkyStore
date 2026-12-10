import { STATUS_STYLES } from '../../utils/formatters';

export default function StatusBadge({ status = 'pending', className = '' }) {
  const key = status?.toLowerCase();
  const style = STATUS_STYLES[key] || 'bg-sky-surface text-sky-muted border-sky-border';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${style} ${className}`}
    >
      {status?.replace(/_/g, ' ')}
    </span>
  );
}
