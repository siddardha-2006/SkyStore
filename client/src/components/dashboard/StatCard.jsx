import SpotlightCard from '../reactbits/SpotlightCard';
import CountUp from '../reactbits/CountUp';

export default function StatCard({
  title,
  value = 0,
  prefix = '',
  suffix = '',
  subtitle,
  icon: Icon,
  accentClass = 'text-sky-aqua',
}) {
  return (
    <SpotlightCard className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-sky-muted">{title}</p>
          <p className="text-2xl font-bold text-sky-text mt-1.5">
            <CountUp to={Number(value) || 0} prefix={prefix} suffix={suffix} />
          </p>
          {subtitle && <p className="text-[11px] text-sky-muted mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`h-10 w-10 rounded-xl bg-sky-surface border border-sky-border flex items-center justify-center shrink-0 ${accentClass}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
