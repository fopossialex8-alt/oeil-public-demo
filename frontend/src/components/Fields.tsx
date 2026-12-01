import { useId, type ReactNode } from 'react';

interface BaseProps {
  label: string;
  hint?: string;
  required?: boolean;
}

function Wrapper({ id, label, hint, required, children }: BaseProps & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span className="field__required"> *</span>}
      </label>
      {children}
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  hint,
  required,
  value,
  onChange,
  type = 'text',
  maxLength,
}: BaseProps & { value: string; onChange: (v: string) => void; type?: string; maxLength?: number }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} required={required}>
      <input id={id} type={type} value={value} required={required} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
    </Wrapper>
  );
}

export function TextArea({
  label,
  hint,
  required,
  value,
  onChange,
  rows = 5,
}: BaseProps & { value: string; onChange: (v: string) => void; rows?: number }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} required={required}>
      <textarea id={id} rows={rows} value={value} required={required} onChange={(e) => onChange(e.target.value)} />
    </Wrapper>
  );
}

/** Champ numérique entier optionnel : vide ⇒ null. */
export function NumberField({
  label,
  hint,
  value,
  onChange,
}: BaseProps & { value: number | null; onChange: (v: number | null) => void }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <input
        id={id}
        type="number"
        min={0}
        step={1}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Math.max(0, Math.floor(Number(e.target.value))))}
      />
    </Wrapper>
  );
}
