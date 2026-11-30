import { useState } from 'react';
import { cn } from '@/lib/utils';

type Props = {
    value: string;
    onChange: (value: string) => void;
    label: string;
    id?: string;
    className?: string;
    required?: boolean;
    invalid?: boolean;
};

export function RupiahInput({
    value,
    onChange,
    label,
    id,
    className,
    required,
    invalid,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [whole, fraction] = value.split('.');
    const displayWhole = editing
        ? whole
        : whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const displayValue =
        fraction === undefined ? displayWhole : `${displayWhole},${fraction}`;

    function updateValue(text: string) {
        const amount = text.replace(/^\s*Rp\s*/i, '').replace(/\s/g, '');
        const decimalDot = /^\d+\.\d{1,2}$/.test(amount);
        const localNumber = /^(?:\d+|\d{1,3}(?:\.\d{3})+)?(?:,\d{0,2})?$/;

        if (decimalDot) {
            onChange(amount);
        } else if (localNumber.test(amount)) {
            const canonical = amount.replace(/\./g, '').replace(',', '.');
            onChange(canonical.startsWith('.') ? `0${canonical}` : canonical);
        }
    }

    return (
        <div className="relative min-w-0">
            <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground"
            >
                Rp
            </span>
            <input
                id={id}
                type="text"
                inputMode="decimal"
                aria-label={id ? undefined : label}
                aria-invalid={invalid || undefined}
                required={required}
                placeholder="0"
                value={displayValue}
                onFocus={() => setEditing(true)}
                onBlur={() => {
                    setEditing(false);
                    if (value.endsWith('.')) onChange(value.slice(0, -1));
                }}
                onChange={(event) => updateValue(event.target.value)}
                className={cn(
                    'min-h-11 w-full rounded-lg border bg-background py-2 pr-3 pl-10 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-primary',
                    className,
                    invalid && 'border-destructive',
                )}
            />
        </div>
    );
}
