export default function ShinyText({ text, className = '' }) {
  return (
    <span
      className={`inline-block bg-gradient-to-r from-sky-muted via-sky-glow to-sky-muted bg-clip-text text-transparent animate-shiny-text ${className}`}
    >
      {text}
    </span>
  );
}
