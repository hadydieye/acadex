import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main
      id="contenu"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <h1 className="text-2xl font-semibold">Page introuvable</h1>
      <p className="text-sm text-muted-foreground">Cet élément n&apos;existe pas ou plus.</p>
      <Button asChild variant="outline">
        <Link href="/">Retour au tableau de bord</Link>
      </Button>
    </main>
  );
}
