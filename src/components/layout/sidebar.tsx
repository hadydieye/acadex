'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { isActive, NAV_ITEMS, SETTINGS_ITEM, type NavItem } from './nav-items';

function SidebarLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={item.label}
      className={cn(
        'relative flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors md:justify-center lg:justify-start',
        active
          ? 'bg-surface-elevated text-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full before:bg-primary'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="md:sr-only lg:not-sr-only">{item.label}</span>
    </Link>
  );
}

/** Sidebar : 240 px (≥ 1024 px), 64 px en icônes (768–1023 px), masquée en mobile. */
export function Sidebar({ semesterLabel }: { semesterLabel?: string | undefined }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface md:flex md:w-16 lg:w-60">
      <div className="flex h-14 flex-col justify-center px-4 md:items-center lg:items-start">
        <span className="font-heading text-lg font-bold tracking-heading">
          <span className="md:hidden lg:inline">ACADEX</span>
          <span className="hidden md:inline lg:hidden" aria-label="ACADEX">
            A
          </span>
        </span>
        {semesterLabel ? (
          <span className="hidden truncate text-xs font-medium text-muted-foreground lg:block">
            {semesterLabel}
          </span>
        ) : null}
      </div>
      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-1 px-2 py-2">
        {NAV_ITEMS.map((item) => (
          <SidebarLink key={item.href} item={item} pathname={pathname} />
        ))}
        <div className="mt-auto border-t border-border pt-2">
          <SidebarLink item={SETTINGS_ITEM} pathname={pathname} />
        </div>
      </nav>
    </aside>
  );
}
