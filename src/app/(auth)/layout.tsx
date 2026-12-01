import type * as React from 'react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="contenu"
      className="aurora-halo flex min-h-dvh items-center justify-center px-4 py-10"
    >
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center font-heading text-2xl font-bold tracking-heading text-foreground">
          ACADEX
        </p>
        {children}
      </div>
    </main>
  );
}
