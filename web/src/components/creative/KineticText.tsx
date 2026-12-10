import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

interface KineticTextProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
  className?: string;
  delay?: number;
  stagger?: number;
}

/**
 * Refined spring-based word kinetic typography inspired by Kawaii Text & React Bits.
 * Preserves semantic text readability and honours reduced-motion preferences.
 */
export function KineticText({
  text,
  as = 'h1',
  className,
  delay = 0.04,
  stagger = 0.045,
}: KineticTextProps) {
  const reduceMotion = useReducedMotion();
  const Tag = as;

  if (reduceMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.split(' ');

  return (
    <Tag className={cn('inline-block', className)}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0">
          <motion.span
            className="inline-block"
            initial={{ y: '105%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 240,
              damping: 26,
              delay: delay + index * stagger,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
