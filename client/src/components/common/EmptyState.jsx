import { PackageOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'Nothing here yet',
  description = 'Try adjusting your filters or explore other sections of SKY STORE.',
  action,
}) {
  return (
    <div className="sky-card p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="h-12 w-12 rounded-xl bg-sky-surface border border-sky-border flex items-center justify-center text-sky-aqua">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-sky-text">{title}</h3>
      <p className="text-sm text-sky-muted max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
