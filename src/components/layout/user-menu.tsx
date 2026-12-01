'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { useTransition } from 'react';
import { signOut } from '@/modules/auth/actions';

/** Menu profil : Paramètres, Se déconnecter (SPECIFICATIONS_UI_UX §2.3, FR-AUTH-005). */
export function UserMenu({ initials }: { initials: string }) {
  const [isSigningOut, startTransition] = useTransition();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="flex size-11 items-center justify-center rounded-full bg-surface-elevated text-sm font-semibold text-foreground md:size-9"
        // Le nom accessible inclut le texte visible (WCAG 2.5.3, règle axe label-content-name-mismatch).
        // Pas de parenthèses : axe les retire avant la comparaison.
        aria-label={`Menu du profil, ${initials}`}
      >
        {initials}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-48 rounded-md border border-border bg-popover p-1 text-popover-foreground"
        >
          <DropdownMenu.Item
            asChild
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-sm px-2 text-sm outline-none data-[highlighted]:bg-accent md:min-h-9"
          >
            <Link href="/settings">
              <Settings className="size-4" strokeWidth={1.75} aria-hidden />
              Paramètres
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          {/* Appel direct de l'action : un <form> dans le menu est démonté par Radix à la
              sélection, ce qui peut annuler la soumission avant son envoi. */}
          <DropdownMenu.Item
            disabled={isSigningOut}
            onSelect={() => startTransition(() => signOut())}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-sm text-danger outline-none data-[highlighted]:bg-accent data-[disabled]:opacity-60 md:min-h-9"
          >
            <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
            Se déconnecter
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
