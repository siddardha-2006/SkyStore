export default function DotGridBackdrop({ className = '' }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(#D8D3C8 1.2px, transparent 1.2px)',
          backgroundSize: '30px 30px',
        }}
      />
      <div
        className="absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full blur-3xl opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(15,118,110,0.22) 0%, rgba(20,20,19,0.06) 55%, transparent 75%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-sky-bg to-transparent" />
    </div>
  );
}
