import type { CSSProperties, ReactNode } from 'react';

/**
 * Entrada suave hecha solo con CSS (clase .reveal en globals.css).
 * No depende de JavaScript: si el JS falla, el contenido igual se ve,
 * y con prefers-reduced-motion aparece sin animación.
 */
export default function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const style = {
    '--reveal-y': `${y}px`,
    animationDelay: `${delay}s`,
  } as CSSProperties;

  return (
    <div className={className ? `reveal ${className}` : 'reveal'} style={style}>
      {children}
    </div>
  );
}
