import React, { useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  glowSize?: number;
}

/**
 * SpotlightCard — a restrained, pointer-following highlight for select cards.
 *
 * Coordinates are written to CSS custom properties instead of React state so
 * moving the mouse never triggers a component re-render. The spotlight is a
 * subtle blue wash, not a glowing sci-fi panel.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(37, 99, 235, 0.08)',
  glowSize = 340,
  ...props
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const node = divRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    node.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }, []);

  const handlePointerEnter = useCallback(() => {
    divRef.current?.setAttribute('data-spotlight', 'on');
  }, []);

  const handlePointerLeave = useCallback(() => {
    divRef.current?.setAttribute('data-spotlight', 'off');
  }, []);

  return (
    <div
      ref={divRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs',
        'transition-[border-color,box-shadow] duration-200 hover:border-slate-300 hover:shadow-md',
        className
      )}
      style={{
        // @ts-expect-error CSS custom properties are valid inline styles.
        '--spot-x': '50%',
        '--spot-y': '50%',
        '--spotlight-color': spotlightColor,
        '--spotlight-size': `${glowSize}px`,
      }}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-data-[spotlight=on]:opacity-100"
        style={{
          background:
            'radial-gradient(var(--spotlight-size) circle at var(--spot-x) var(--spot-y), var(--spotlight-color), transparent 72%)',
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
