import type { BusinessProfile } from './store';

/** Invoice numbers start here when the owner hasn't set their own in My Business. */
export const FIRST_INVOICE_NO = 1001;
/** Days until an invoice is due when neither the job notes nor My Business say. */
export const DEFAULT_DUE_DAYS = 14;

export type InvoiceFacts = {
  kind: 'invoice' | 'estimate';
  number: string;
  date: string;
  /** Due date for invoices; null for estimates or when the job notes give their own due date. */
  dueDate: string | null;
  dueNote: string | null;
  /** Tax rate as a percent number (e.g. 9.375), 0 for no tax, or null when not known. */
  taxRate: number | null;
  /** Where the tax rate came from, for the prompt. */
  taxSource: 'notes' | 'notes-none' | 'profile' | null;
};

const fmt = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

/** Reads a whole number out of a My Business field like "1001", "#1001" or "INV-1001". */
export function parseInvoiceNo(s: string | undefined): number | null {
  const m = (s ?? '').match(/(\d{1,9})\s*$/);
  const n = m ? parseInt(m[1], 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function nextInvoiceNo(p: BusinessProfile): number {
  return parseInvoiceNo(p.nextInvoice) ?? FIRST_INVOICE_NO;
}

/** Reads a percent like "9.375", "9.375%" or "7.25 %". Returns null when blank or not a number. */
export function parsePercent(s: string | undefined): number | null {
  const m = (s ?? '').replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) && n >= 0 && n < 100 ? n : null;
}

/** Days until due from the job notes ("net 15", "due in 30 days", "due on receipt"), or null. */
export function dueDaysFromNotes(notes: string): number | null {
  if (/\bdue\s+(on|upon|at)\s+receipt\b/i.test(notes)) return 0;
  const net = notes.match(/\bnet[\s-]*(\d{1,3})\b/i);
  if (net) return parseInt(net[1], 10);
  const inDays = notes.match(/\bdue\s+(?:with)?in\s+(\d{1,3})\s+days?\b/i);
  if (inDays) return parseInt(inDays[1], 10);
  return null;
}

/** True when the notes name their own due date we can't read, like "due Jan 5". */
function notesHaveOwnDueDate(notes: string): boolean {
  return /\bdue\s+(by|on)?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[/-]\d{1,2})/i.test(notes);
}

/** Tax from the job notes: "no tax" / "tax exempt" gives 0, "8.25% tax" or "tax 8.25%" gives the rate. */
export function taxFromNotes(notes: string): number | null {
  if (/\b(no|without)\s+(sales\s+)?tax\b|\btax[\s-]*(exempt|free)\b|\bnon[\s-]*taxable\b/i.test(notes)) return 0;
  const a = notes.match(/(\d+(?:\.\d+)?)\s*%\s*(?:sales\s+)?tax\b/i);
  if (a) return parseFloat(a[1]);
  const b = notes.match(/\btax(?:\s+rate)?\s*(?:of|at|is|:|=)?\s*(\d+(?:\.\d+)?)\s*%/i);
  if (b) return parseFloat(b[1]);
  return null;
}

export function invoiceFacts(values: Record<string, string>, p: BusinessProfile, today = new Date()): InvoiceFacts {
  const kind = /estimate|quote|bid/i.test(values.docType ?? '') ? 'estimate' : 'invoice';
  const notes = values.notes ?? '';
  const n = nextInvoiceNo(p);

  let dueDate: string | null = null;
  let dueNote: string | null = null;
  if (kind === 'invoice') {
    const fromNotes = dueDaysFromNotes(notes);
    if (fromNotes == null && notesHaveOwnDueDate(notes)) {
      dueNote = 'Use the due date written in the job notes.';
    } else {
      const days = fromNotes ?? parseInt(p.dueDays?.trim() || '', 10);
      const d = Number.isFinite(days) && days >= 0 ? days : DEFAULT_DUE_DAYS;
      const due = new Date(today);
      due.setDate(due.getDate() + d);
      dueDate = d === 0 ? `${fmt(due)} (due on receipt)` : `${fmt(due)} (net ${d})`;
    }
  }

  const noteTax = taxFromNotes(notes);
  const profileTax = parsePercent(p.taxRate);
  const taxRate = noteTax ?? profileTax;
  const taxSource = noteTax != null ? (noteTax === 0 ? 'notes-none' : 'notes') : profileTax != null ? 'profile' : null;

  return {
    kind,
    number: kind === 'estimate' ? `EST-${n}` : String(n),
    date: fmt(today),
    dueDate,
    dueNote,
    taxRate,
    taxSource,
  };
}

/** The block of fixed values the agent must copy, so nothing comes back as a [placeholder]. */
export function invoiceFactsBlock(f: InvoiceFacts, p: BusinessProfile): string {
  const label = f.kind === 'estimate' ? 'Estimate' : 'Invoice';
  const lines = [`${label} number: ${f.number}`, `${label} date: ${f.date}`];
  if (f.dueDate) lines.push(`Due date: ${f.dueDate}`);
  if (f.dueNote) lines.push(f.dueNote);
  if (f.taxRate == null || f.taxRate === 0) {
    lines.push(
      f.taxSource === 'notes-none'
        ? 'Tax: none (the job notes say no tax). Do not add a tax line. Total equals subtotal.'
        : 'Tax: none set. Do not add a tax line or a tax placeholder. Total equals subtotal.',
    );
  } else {
    lines.push(
      `Sales tax rate: ${f.taxRate}%. Show a "Tax (${f.taxRate}%)" line equal to the subtotal times ${f.taxRate / 100}, rounded to the cent, unless the job notes mark an item as not taxable. Total equals subtotal plus tax.`,
    );
  }
  if (p.address?.trim()) lines.push(`From address: ${p.address.trim()}`);
  if (p.payTo?.trim()) lines.push(`How to pay: ${p.payTo.trim()}`);
  lines.push(
    `Rules for this ${label.toLowerCase()}: copy the values above exactly. Never write a placeholder in [square brackets] for the number, dates, tax or addresses. If the client has no address, show only their name. If no "How to pay" is given, leave payment instructions out instead of mentioning an account. Show money with a $ sign and two decimals.`,
  );
  return lines.join('\n');
}
