import type { ReactNode } from 'react';

export const field = 'min-h-11 w-full rounded-md border border-rule bg-surface px-3 text-base';
export const button = 'inline-flex min-h-11 items-center justify-center rounded-md border border-ink/25 bg-surface px-4 font-semibold hover:border-ink disabled:opacity-50';
export const primary = 'inline-flex min-h-11 items-center justify-center rounded-md bg-crimson px-5 font-semibold text-white hover:bg-crimson-dark disabled:opacity-50';
export const quiet = 'inline-flex min-h-11 items-center font-semibold underline decoration-rule underline-offset-4 hover:decoration-crimson disabled:opacity-50';

export function Fieldset({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 border-t border-rule pt-5">
      <legend className="float-left mb-1 w-full font-display text-xl font-bold">{title}</legend>
      {hint && <p className="clear-both text-muted">{hint}</p>}
      <div className="clear-both grid gap-4 pt-2">{children}</div>
    </fieldset>
  );
}

export function Choices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([id, text]) => (
        <label key={id} className="flex min-h-11 cursor-pointer items-center rounded-md border border-rule bg-surface px-4 has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-crimson">
          <input type="radio" name={label} checked={value === id} onChange={() => onChange(id)} className="sr-only" />
          {text}
        </label>
      ))}
    </div>
  );
}

export function Chip({ children, onRemove, name }: { children: ReactNode; onRemove: () => void; name: string }) {
  return (
    <span className="inline-flex min-h-11 max-w-full items-center rounded-md border border-rule bg-canvas pl-3">
      <span className="min-w-0 break-words">{children}</span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="min-h-11 min-w-11 text-lg text-muted hover:text-crimson">×</button>
    </span>
  );
}

/** Enter, a comma or the button adds the word. */
export function AddWord({ label, onAdd, children }: { label: string; onAdd: (word: string) => void; children?: ReactNode }) {
  const add = (input: HTMLInputElement) => {
    const word = input.value.replace(/,+$/, '').trim();
    if (word) onAdd(word);
    input.value = '';
  };
  return (
    <span className="flex max-w-full flex-wrap gap-2">
      <input type="text" aria-label={label} placeholder={label} maxLength={80} className={`${field} w-44! grow sm:grow-0`}
        onKeyDown={(e) => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === ',') { e.preventDefault(); add(e.currentTarget); } }} />
      {children}
      <button type="button" className={button} onClick={(e) => add(e.currentTarget.parentElement!.querySelector('input')!)}>Add</button>
    </span>
  );
}
