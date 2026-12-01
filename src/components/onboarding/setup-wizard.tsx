'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, CalendarClock, FileUp, ListTree, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/shared/form-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { applyActionError } from '@/lib/form';
import { cn, formatDate } from '@/lib/utils';
import { createAcademicYear, createSemester, createSubject } from '@/modules/academics/actions';
import { SubjectFields } from '@/modules/academics/components/subject-fields';
import { subjectDefaults } from '@/modules/academics/components/subject-form-dialog';
import { isWithin, MAX_YEAR_MONTHS, periodIssue } from '@/modules/academics/rules';
import {
  createSubjectSchema,
  PERIOD_MESSAGES,
  type CreateSubjectInput,
} from '@/modules/academics/schema';
import { updateProfile } from '@/modules/settings/actions';
import { updateProfileSchema, type UpdateProfileInput } from '@/modules/settings/schema';

type Step = 1 | 2 | 3 | 'done';
type Year = { id: string; label: string; startDate: string; endDate: string };

const STEPS = ['Profil', 'Année et semestre', 'Matières'] as const;

function Stepper({ step }: { step: Step }) {
  const current = step === 'done' ? 4 : step;
  return (
    <ol className="mb-6 flex gap-2" aria-label="Étapes de la configuration">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? 'done' : n === current ? 'current' : 'todo';
        return (
          <li
            key={label}
            aria-current={state === 'current' ? 'step' : undefined}
            className="flex flex-1 flex-col gap-2"
          >
            <span
              className={cn('h-1 rounded-full', state === 'todo' ? 'bg-border' : 'bg-primary')}
            />
            <span
              className={cn(
                'text-xs',
                state === 'current' ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              {n}. {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// --- Étape 1 : profil ---
function ProfileStep({ profile, onDone }: { profile: UpdateProfileInput; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onTouched',
    defaultValues: profile,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await updateProfile(values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error));
        return;
      }
      onDone();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField id="p-name" label="Nom complet" error={errors.fullName?.message}>
        <Input id="p-name" autoComplete="name" {...form.register('fullName')} />
      </FormField>
      <FormField id="p-university" label="Université" error={errors.university?.message}>
        <Input id="p-university" {...form.register('university')} />
      </FormField>
      <FormField id="p-program" label="Formation" error={errors.program?.message}>
        <Input id="p-program" {...form.register('program')} />
      </FormField>
      <FormField
        id="p-timezone"
        label="Fuseau horaire"
        hint="Identifiant IANA, par exemple Africa/Conakry."
        error={errors.timezone?.message}
      >
        <Input id="p-timezone" {...form.register('timezone')} />
      </FormField>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Button type="submit" pending={pending}>
        Continuer
      </Button>
    </form>
  );
}

// --- Étape 2 : année et semestre courants ---
const yearSemesterSchema = z
  .object({
    label: z.string().trim().min(4, 'Au moins 4 caractères.').max(20, 'Au plus 20 caractères.'),
    yearStart: z.string().min(1, 'Date requise.'),
    yearEnd: z.string().min(1, 'Date requise.'),
    semesterName: z.string().trim().min(1, 'Le nom est requis.').max(60),
    semesterStart: z.string().min(1, 'Date requise.'),
    semesterEnd: z.string().min(1, 'Date requise.'),
  })
  .superRefine((v, ctx) => {
    const yearIssue = periodIssue(v.yearStart, v.yearEnd, MAX_YEAR_MONTHS);
    if (yearIssue)
      ctx.addIssue({ code: 'custom', path: ['yearEnd'], message: PERIOD_MESSAGES[yearIssue] });
    const semIssue = periodIssue(v.semesterStart, v.semesterEnd);
    if (semIssue) {
      ctx.addIssue({ code: 'custom', path: ['semesterEnd'], message: PERIOD_MESSAGES[semIssue] });
    } else if (
      !yearIssue &&
      !isWithin(
        { startDate: v.semesterStart, endDate: v.semesterEnd },
        { startDate: v.yearStart, endDate: v.yearEnd },
      )
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['semesterStart'],
        message: `Les dates du semestre doivent être comprises dans l'année ${v.label}.`,
      });
    }
  });
type YearSemesterValues = z.infer<typeof yearSemesterSchema>;

function YearSemesterStep({
  existingYear,
  suggestedLabel,
  onDone,
}: {
  existingYear: Year | null;
  suggestedLabel: string;
  onDone: (semesterId: string) => void;
}) {
  const [year, setYear] = useState<Year | null>(existingYear);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<YearSemesterValues>({
    resolver: zodResolver(yearSemesterSchema),
    mode: 'onTouched',
    defaultValues: {
      label: year?.label ?? suggestedLabel,
      yearStart: year?.startDate ?? '',
      yearEnd: year?.endDate ?? '',
      semesterName: 'Semestre 1',
      semesterStart: '',
      semesterEnd: '',
    },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((v) => {
    setFormError(null);
    startTransition(async () => {
      // L'année validée est conservée même si le semestre échoue (P03, cas alternatif).
      let current = year;
      if (!current) {
        const created = await createAcademicYear({
          label: v.label,
          startDate: v.yearStart,
          endDate: v.yearEnd,
          isCurrent: true,
        });
        if (!created.ok) {
          setFormError(applyActionError(form, created.error, { DUPLICATE_NAME: 'label' }));
          return;
        }
        current = {
          id: created.data.id,
          label: v.label,
          startDate: v.yearStart,
          endDate: v.yearEnd,
        };
        setYear(current);
      }
      const semester = await createSemester({
        academicYearId: current.id,
        name: v.semesterName,
        orderIndex: 1,
        startDate: v.semesterStart,
        endDate: v.semesterEnd,
        isCurrent: true,
      });
      if (!semester.ok) {
        const { fieldErrors, ...rest } = semester.error;
        const mapped = fieldErrors
          ? Object.fromEntries(
              Object.entries(fieldErrors).map(([k, m]) => [
                { name: 'semesterName', startDate: 'semesterStart', endDate: 'semesterEnd' }[k] ??
                  k,
                m,
              ]),
            )
          : undefined;
        setFormError(
          applyActionError(
            form,
            { ...rest, ...(mapped ? { fieldErrors: mapped } : {}) },
            {
              DUPLICATE_NAME: 'semesterName',
              DATE_OUT_OF_RANGE: 'semesterStart',
            },
          ),
        );
        return;
      }
      onDone(semester.data.id);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {year ? (
        <Alert tone="success">
          Année {year.label} enregistrée (du {formatDate(year.startDate)} au{' '}
          {formatDate(year.endDate)}).
        </Alert>
      ) : (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-sm font-medium">Année universitaire courante</legend>
          <FormField id="w-label" label="Libellé" error={errors.label?.message}>
            <Input id="w-label" {...form.register('label')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="w-ystart" label="Début" error={errors.yearStart?.message}>
              <Input id="w-ystart" type="date" {...form.register('yearStart')} />
            </FormField>
            <FormField id="w-yend" label="Fin" error={errors.yearEnd?.message}>
              <Input id="w-yend" type="date" {...form.register('yearEnd')} />
            </FormField>
          </div>
        </fieldset>
      )}
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-sm font-medium">Semestre courant</legend>
        <FormField id="w-sname" label="Nom" error={errors.semesterName?.message}>
          <Input id="w-sname" {...form.register('semesterName')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="w-sstart" label="Début" error={errors.semesterStart?.message}>
            <Input id="w-sstart" type="date" {...form.register('semesterStart')} />
          </FormField>
          <FormField id="w-send" label="Fin" error={errors.semesterEnd?.message}>
            <Input id="w-send" type="date" {...form.register('semesterEnd')} />
          </FormField>
        </div>
      </fieldset>
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
      <Button type="submit" pending={pending}>
        Continuer
      </Button>
    </form>
  );
}

// --- Étape 3 : matières (au moins une) ---
function SubjectsStep({
  semesterId,
  existingCount,
  onDone,
}: {
  semesterId: string;
  existingCount: number;
  onDone: () => void;
}) {
  const [added, setAdded] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CreateSubjectInput>({
    resolver: zodResolver(createSubjectSchema),
    mode: 'onTouched',
    defaultValues: subjectDefaults(semesterId),
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    startTransition(async () => {
      const result = await createSubject(values);
      if (!result.ok) {
        setFormError(applyActionError(form, result.error, { DUPLICATE_NAME: 'name' }));
        return;
      }
      setAdded((list) => [...list, values.name.trim()]);
      form.reset({ ...subjectDefaults(semesterId), colorHex: values.colorHex });
      form.setFocus('name');
    });
  });

  const total = existingCount + added.length;

  return (
    <div className="flex flex-col gap-4">
      {added.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm" aria-label="Matières ajoutées">
          {added.map((name) => (
            <li key={name} className="flex items-center gap-2">
              <Check className="size-4 text-success" strokeWidth={1.75} aria-hidden />
              {name}
            </li>
          ))}
        </ul>
      ) : null}
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <SubjectFields form={form} idPrefix="w-subject" compact />
        {formError ? <Alert tone="danger">{formError}</Alert> : null}
        <Button type="submit" variant="outline" pending={pending}>
          <Plus strokeWidth={1.75} aria-hidden />
          Ajouter la matière
        </Button>
      </form>
      <Button onClick={onDone} disabled={total === 0}>
        Terminer la configuration
      </Button>
      {total === 0 ? (
        <p className="text-xs text-muted-foreground">Ajoutez au moins une matière pour terminer.</p>
      ) : null}
    </div>
  );
}

const NEXT_STEPS = [
  { href: '/planner', icon: CalendarClock, label: 'Saisir l’emploi du temps type' },
  { href: '/documents', icon: FileUp, label: 'Importer un premier document' },
  { href: '/academics', icon: ListTree, label: 'Créer les chapitres de vos matières' },
] as const;

/**
 * Assistant de configuration initiale (P03) : reprend à la première étape incomplète.
 * L'étape 1 est proposée tant qu'aucune année n'existe.
 */
export function SetupWizard({
  profile,
  currentYear,
  currentSemesterId,
  subjectsInCurrentSemester,
  suggestedLabel,
}: {
  profile: UpdateProfileInput;
  currentYear: Year | null;
  currentSemesterId: string | null;
  subjectsInCurrentSemester: number;
  suggestedLabel: string;
}) {
  const [step, setStep] = useState<Step>(!currentYear ? 1 : !currentSemesterId ? 2 : 3);
  const [semesterId, setSemesterId] = useState(currentSemesterId);

  const titles: Record<Step, string> = {
    1: 'Votre profil',
    2: 'Votre année et votre semestre',
    3: 'Vos matières',
    done: 'Configuration terminée',
  };

  return (
    <Card className="mx-auto flex w-full max-w-xl flex-col">
      <Stepper step={step} />
      <h2 className="mb-4 text-lg font-semibold">{titles[step]}</h2>
      {step === 1 ? <ProfileStep profile={profile} onDone={() => setStep(2)} /> : null}
      {step === 2 ? (
        <YearSemesterStep
          existingYear={currentYear}
          suggestedLabel={suggestedLabel}
          onDone={(id) => {
            setSemesterId(id);
            setStep(3);
          }}
        />
      ) : null}
      {step === 3 && semesterId ? (
        <SubjectsStep
          semesterId={semesterId}
          existingCount={subjectsInCurrentSemester}
          onDone={() => setStep('done')}
        />
      ) : null}
      {step === 'done' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Votre cursus est prêt. Pour aller plus loin :
          </p>
          {NEXT_STEPS.map(({ href, icon: Icon, label }) => (
            <Button key={href} asChild variant="outline" className="justify-start">
              <Link href={href}>
                <Icon strokeWidth={1.75} aria-hidden />
                {label}
              </Link>
            </Button>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
