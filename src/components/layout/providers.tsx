'use client';

import { ThemeProvider } from 'next-themes';
import { Toaster } from 'sonner';
import type * as React from 'react';

/** Fournisseurs globaux : thème Sombre par défaut (BR-114), toasts (SPECIFICATIONS_UI_UX §4). */
export function Providers({ children, nonce }: { children: React.ReactNode; nonce?: string }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      themes={['dark', 'light']}
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      {children}
      <Toaster position="bottom-right" closeButton toastOptions={{ duration: 4000 }} />
    </ThemeProvider>
  );
}
