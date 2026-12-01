import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import type { ActionResult } from '@/lib/action';

type ActionError = Extract<ActionResult<never>, { ok: false }>['error'];

/**
 * Reporte une erreur de Server Action sur le formulaire (SPECIFICATIONS_UI_UX §4) : erreurs par
 * champ sous les inputs, focus sur le premier champ en erreur ; `subCodeFields` place une erreur
 * métier (ex. DUPLICATE_NAME) sous le champ concerné. Renvoie le message global restant, s'il y
 * en a un.
 */
export function applyActionError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: ActionError,
  subCodeFields: Partial<Record<string, Path<T>>> = {},
): string | null {
  const fields = Object.entries(error.fieldErrors ?? {}).filter(([k]) => k !== '_');
  const subCodeField = error.subCode ? subCodeFields[error.subCode] : undefined;
  if (subCodeField) fields.unshift([subCodeField, [error.message]]);
  if (fields.length === 0) return error.message;

  fields.forEach(([name, messages], i) => {
    form.setError(
      name as Path<T>,
      { type: 'server', message: messages[0] ?? error.message },
      { shouldFocus: i === 0 },
    );
  });
  return null;
}
