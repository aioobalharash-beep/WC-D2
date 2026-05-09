import React, { useEffect, useState } from 'react';
import { cn } from '@/src/lib/utils';

/**
 * BRUTALIST MULTI-PROPERTY TOGGLE
 * Industrial block switch — solid black border, sharp corners, accent fill on
 * the active cell. Each option is a labelled cell in a single horizontal bar.
 */

export interface PropertyOption {
  id: string;
  label: string;
}

interface PropertyToggleProps {
  options?: PropertyOption[];
  value?: string;
  onChange?: (id: string) => void;
  storageKey?: string;
}

const DEFAULT_OPTIONS: PropertyOption[] = [
  { id: 'woody-01', label: 'WOODY/01' },
  { id: 'woody-02', label: 'WOODY/02' },
];

const STORAGE_KEY_DEFAULT = 'bx:active-property';
const PROPERTY_CHANGE_EVENT = 'bx:property-change';

export const PropertyToggle: React.FC<PropertyToggleProps> = ({
  options = DEFAULT_OPTIONS,
  value,
  onChange,
  storageKey = STORAGE_KEY_DEFAULT,
}) => {
  const [internal, setInternal] = useState<string>(() => {
    if (typeof window === 'undefined') return options[0]?.id ?? '';
    return window.localStorage.getItem(storageKey) ?? options[0]?.id ?? '';
  });

  const active = value ?? internal;

  useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (typeof id === 'string' && id !== internal) setInternal(id);
    };
    window.addEventListener(PROPERTY_CHANGE_EVENT, handler);
    return () => window.removeEventListener(PROPERTY_CHANGE_EVENT, handler);
  }, [internal]);

  const select = (id: string) => {
    if (value === undefined) setInternal(id);
    onChange?.(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, id);
      window.dispatchEvent(new CustomEvent(PROPERTY_CHANGE_EVENT, { detail: id }));
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Property"
      className="inline-flex items-stretch border-2 border-bx-black bg-bx-white"
    >
      <span className="hidden sm:flex items-center px-3 border-r-2 border-bx-black bg-bx-black text-bx-white font-headline uppercase text-[10px] tracking-widest">
        UNIT
      </span>
      {options.map((opt, i) => {
        const isActive = active === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => select(opt.id)}
            className={cn(
              'px-4 py-2 font-headline uppercase tracking-widest text-xs duration-100 transition-colors',
              i > 0 && 'border-l-2 border-bx-black',
              isActive
                ? 'bg-bx-orange text-bx-black'
                : 'bg-bx-white text-bx-black hover:bg-bx-black hover:text-bx-white',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

/** Read the currently selected property id (for use outside the toggle). */
export const getActiveProperty = (storageKey = STORAGE_KEY_DEFAULT): string | null => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(storageKey);
};

export const PROPERTY_TOGGLE_EVENT = PROPERTY_CHANGE_EVENT;
