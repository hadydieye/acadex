'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { MoreHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { isActive, NAV_ITEMS, SETTINGS_ITEM } from './nav-items';

const PRIMARY = NAV_ITEMS.filter((i) => i.mobile);
const MORE = [...NAV_ITEMS.filter((i) => !i.mobile), SETTINGS_ITEM];

/** Barre inférieure mobile (< 768 px) : 5 entrées + « Plus » (SPECIFICATIONS_UI_UX §2.2). */
export function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const moreActive = MORE.some((i) => isActive(pathname, i.href));

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="grid h-16 grid-cols-6">
        {PRIMARY.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                <span className="max-w-full truncate px-0.5">
                  {item.label === 'Tableau de bord' ? 'Accueil' : item.label}
                </span>
              </Link>
            </li>
          );
        })}
        <li>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              className={cn(
                'flex h-full min-h-11 w-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                moreActive ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
              <span>Plus</span>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-background/70" />
              <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 rounded-t-lg border-t border-border bg-popover p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-popover-foreground">
                <div className="mb-3 flex items-center justify-between">
                  <Dialog.Title className="font-heading text-base font-semibold">Plus</Dialog.Title>
                  <Dialog.Close
                    className="flex size-11 items-center justify-center rounded-md hover:bg-accent"
                    aria-label="Fermer"
                  >
                    <X className="size-5" strokeWidth={1.75} aria-hidden />
                  </Dialog.Close>
                </div>
                <Dialog.Description className="sr-only">
                  Autres sections d&apos;ACADEX
                </Dialog.Description>
                <ul className="flex flex-col gap-1">
                  {MORE.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium',
                            active
                              ? 'bg-surface-elevated text-foreground'
                              : 'text-muted-foreground hover:bg-accent',
                          )}
                        >
                          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </li>
      </ul>
    </nav>
  );
}
