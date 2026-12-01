import type { Metadata } from 'next';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoginForm } from '@/modules/auth/components/login-form';

export const metadata: Metadata = { title: 'Connexion' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; message?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <span className="sr-only">ACADEX — </span>Connexion
        </CardTitle>
        <CardDescription>Espace privé — accès réservé au propriétaire.</CardDescription>
      </CardHeader>
      <LoginForm next={next} />
    </Card>
  );
}
