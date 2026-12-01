import type { Metadata } from 'next';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NewPasswordForm } from '@/modules/auth/components/new-password-form';

export const metadata: Metadata = { title: 'Nouveau mot de passe' };

export default function UpdatePasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Nouveau mot de passe</CardTitle>
        <CardDescription>Choisissez un mot de passe d&apos;au moins 12 caractères.</CardDescription>
      </CardHeader>
      <NewPasswordForm />
    </Card>
  );
}
