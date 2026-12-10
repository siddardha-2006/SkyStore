import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, count = null, size = 'sm' }) {
  const iconSize = size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const rounded = Math.round(Number(rating) || 0);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSize} ${
              star <= rounded ? 'fill-amber-400 text-amber-400' : 'text-sky-border'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-sky-text">{Number(rating || 0).toFixed(1)}</span>
      {count !== null && <span className="text-xs text-sky-muted">({count})</span>}
    </div>
  );
}
