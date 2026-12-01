import type { Metadata } from 'next';
import { ShieldX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { signOut } from '@/modules/auth/actions';

export const metadata: Metadata = { title: 'Accès refusé' };

/** Écran 403 : compte authentifié non propriétaire (M00 §4.2). Aucune donnée chargée. */
export default function ForbiddenPage() {
  return (
    <main id="contenu" className="flex min-h-dvh items-center justify-center px-4">
      <Card className="flex max-w-sm flex-col items-center gap-4 text-center">
        <ShieldX className="size-6 text-danger" strokeWidth={1.75} aria-hidden />
        <h1 className="text-xl font-semibold">Accès refusé</h1>
        <p className="text-sm text-muted-foreground">
          Ce compte n&apos;est pas autorisé à accéder à cet espace ACADEX.
        </p>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Se déconnecter
          </Button>
        </form>
      </Card>
    </main>
  );
}
