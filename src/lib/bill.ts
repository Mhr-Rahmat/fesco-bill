export function normalizeReference(value: string): string {
  return value.replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\s-]/g, '');
}
export function validReference(value: string): boolean { return /^\d{14}$/.test(normalizeReference(value)); }

// Matches the browser POST used by the supplied bill-checker HTML.
export const officialBillEndpoint = 'https://bill.pitc.com.pk/fescobill/general';
export type BillLookupMode = 'auto' | 'refno' | 'appno';
export function createBillLookup(value: string, mode: BillLookupMode = 'auto'): { type: 'refno' | 'appno'; number: string; url: string } | null {
  const number = normalizeReference(value);
  const type = /^\d{14}$/.test(number) ? 'refno' : /^\d{10}$/.test(number) ? 'appno' : null;
  if (!type || (mode !== 'auto' && mode !== type)) return null;
  const destination = new URL(officialBillEndpoint);
  destination.searchParams.set(type,number);
  return { type, number, url: destination.href };
}
