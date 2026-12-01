import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

/**
 * Topbar collante, verre dépoli (DESIGN_SYSTEM §4.2). La recherche globale et la cloche de
 * notifications sont ajoutées en Phase 3 (modules search et notifications).
 */
export function Topbar({ initials }: { initials: string }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-surface/80 px-4 backdrop-blur-md">
      <span className="font-heading text-base font-bold tracking-heading md:hidden">ACADEX</span>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <UserMenu initials={initials} />
      </div>
    </header>
  );
}
