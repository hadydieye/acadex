import type { Metadata } from 'next';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ResetRequestForm } from '@/modules/auth/components/reset-request-form';

export const metadata: Metadata = { title: 'Mot de passe oublié' };

export default function ResetPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mot de passe oublié</CardTitle>
        <CardDescription>
          Saisissez votre adresse pour recevoir un lien de réinitialisation.
        </CardDescription>
      </CardHeader>
      <ResetRequestForm />
    </Card>
  );
}
