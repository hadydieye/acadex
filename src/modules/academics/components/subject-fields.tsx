'use client';

import type { UseFormReturn } from 'react-hook-form';
import { FormField } from '@/components/shared/form-field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SUBJECT_COLORS } from '../rules';
import type { CreateSubjectInput } from '../schema';

/** Champs d'une matière (M02 §5), partagés par la modale et l'assistant P03. */
export function SubjectFields({
  form,
  idPrefix,
  compact = false,
}: {
  form: UseFormReturn<CreateSubjectInput>;
  idPrefix: string;
  compact?: boolean;
}) {
  const { errors } = form.formState;
  const selected = form.watch('colorHex');
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <FormField id={id('name')} label="Nom" error={errors.name?.message}>
          <Input id={id('name')} aria-invalid={!!errors.name} {...form.register('name')} />
        </FormField>
        <FormField id={id('code')} label="Code (facultatif)" error={errors.code?.message}>
          <Input
            id={id('code')}
            placeholder="MATH-101"
            aria-invalid={!!errors.code}
            {...form.register('code', {
              setValueAs: (v: string) => (typeof v === 'string' ? v.toUpperCase() : v),
            })}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={id('credits')} label="Crédits" error={errors.credits?.message}>
          <Input
            id={id('credits')}
            type="number"
            min={0.5}
            max={30}
            step={0.5}
            aria-invalid={!!errors.credits}
            {...form.register('credits')}
          />
        </FormField>
        {compact ? null : (
          <FormField
            id={id('target')}
            label="Objectif de maîtrise (%)"
            error={errors.targetMasteryPct?.message}
          >
            <Input
              id={id('target')}
              type="number"
              min={0}
              max={100}
              aria-invalid={!!errors.targetMasteryPct}
              {...form.register('targetMasteryPct')}
            />
          </FormField>
        )}
      </div>
      {compact ? null : (
        <FormField
          id={id('professor')}
          label="Enseignant (facultatif)"
          error={errors.professorName?.message}
        >
          <Input id={id('professor')} {...form.register('professorName')} />
        </FormField>
      )}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Couleur</legend>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_COLORS.map((color, i) => (
            <label
              key={color}
              className={cn(
                'flex size-11 cursor-pointer items-center justify-center rounded-full border-2 md:size-9',
                selected === color ? 'border-foreground' : 'border-transparent',
              )}
            >
              <input
                type="radio"
                value={color}
                className="sr-only"
                aria-label={`Couleur ${i + 1}`}
                {...form.register('colorHex')}
              />
              <span
                className="size-7 rounded-full md:size-6"
                // Couleur de donnée choisie par l'utilisateur, pas un jeton du thème.
                style={{ backgroundColor: color }}
                aria-hidden
              />
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
