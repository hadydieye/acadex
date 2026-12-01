import { cn } from '@/lib/utils';

const TONES = {
  neutral: 'border-border text-muted-foreground',
  info: 'border-info/40 text-info',
  primary: 'border-primary/40 text-primary',
  warning: 'border-warning/40 text-warning',
  success: 'border-success/40 text-success',
} as const;

export type StatusTone = keyof typeof TONES;

/** Badge d'état : libellé toujours écrit, la couleur n'est qu'un renfort (NFR-A11Y). */
export function StatusBadge({ label, tone }: { label: string; tone: StatusTone }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium',
        TONES[tone],
      )}
    >
      {label}
    </span>
  );
}
