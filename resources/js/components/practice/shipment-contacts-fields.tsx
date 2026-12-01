import { useId } from 'react';
import { Input } from '@/components/ui/input';
import type { ShipmentContacts } from '@/types';

const parties = [
    { key: 'sender', label: 'Pengirim' },
    { key: 'recipient', label: 'Penerima' },
] as const;

type Props = {
    contacts: ShipmentContacts;
    onChange: (field: keyof ShipmentContacts, value: string) => void;
    errors: Partial<Record<keyof ShipmentContacts, string>>;
};

export function ShipmentContactsFields({ contacts, onChange, errors }: Props) {
    const id = useId();

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {parties.map(({ key, label }) => {
                const address = `${key}_address` as const;
                const name = `${key}_name` as const;
                const phone = `${key}_phone` as const;

                return (
                    <fieldset
                        key={key}
                        className="min-w-0 space-y-3 rounded-lg border p-3"
                    >
                        <legend className="px-1 text-sm font-semibold">
                            {label}
                        </legend>
                        <label
                            className="grid gap-1 text-sm font-medium"
                            htmlFor={`${id}-${name}`}
                        >
                            Nama {label.toLowerCase()}
                            <Input
                                id={`${id}-${name}`}
                                type="text"
                                maxLength={150}
                                value={contacts[name] ?? ''}
                                onChange={(event) =>
                                    onChange(name, event.target.value)
                                }
                                aria-invalid={Boolean(errors[name])}
                                className="min-h-11"
                            />
                            {errors[name] && (
                                <span className="text-xs text-destructive">
                                    {errors[name]}
                                </span>
                            )}
                        </label>
                        <label
                            className="grid gap-1 text-sm font-medium"
                            htmlFor={`${id}-${address}`}
                        >
                            Alamat lengkap
                            <textarea
                                id={`${id}-${address}`}
                                rows={3}
                                maxLength={500}
                                value={contacts[address] ?? ''}
                                onChange={(event) =>
                                    onChange(address, event.target.value)
                                }
                                aria-invalid={Boolean(errors[address])}
                                placeholder="Jalan, nomor, kelurahan, dan kode pos"
                                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary"
                            />
                            {errors[address] && (
                                <span className="text-xs text-destructive">
                                    {errors[address]}
                                </span>
                            )}
                        </label>
                        <label
                            className="grid gap-1 text-sm font-medium"
                            htmlFor={`${id}-${phone}`}
                        >
                            Telepon (opsional)
                            <Input
                                id={`${id}-${phone}`}
                                type="tel"
                                maxLength={32}
                                value={contacts[phone] ?? ''}
                                onChange={(event) =>
                                    onChange(phone, event.target.value)
                                }
                                aria-invalid={Boolean(errors[phone])}
                                className="min-h-11"
                            />
                            {errors[phone] && (
                                <span className="text-xs text-destructive">
                                    {errors[phone]}
                                </span>
                            )}
                        </label>
                    </fieldset>
                );
            })}
        </div>
    );
}
