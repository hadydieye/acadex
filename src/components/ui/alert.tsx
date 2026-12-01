import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

const STYLES = {
  info: { icon: Info, className: 'border-info/40 text-info' },
  success: { icon: CheckCircle2, className: 'border-success/40 text-success' },
  warning: { icon: AlertTriangle, className: 'border-warning/40 text-warning' },
  danger: { icon: XCircle, className: 'border-danger/40 text-danger' },
} as const;

/** Message d'état : couleur sémantique + icône + texte, jamais la couleur seule. */
export function Alert({
  tone = 'info',
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { tone?: keyof typeof STYLES }) {
  const { icon: Icon, className: toneClass } = STYLES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-md border bg-surface px-3 py-2 text-sm',
        toneClass,
        className,
      )}
      {...props}
    >
      <Icon className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <div className="text-foreground">{children}</div>
    </div>
  );
}
