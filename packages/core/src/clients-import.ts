/** Reads a clients CSV exported from Excel, Google Sheets or another salon app. Pure functions, no I/O. */
export const MAX_IMPORT_ROWS = 2000;
export const MAX_IMPORT_BYTES = 500_000;

/** Splits CSV text into rows of cells. Handles quotes, escaped quotes, commas or semicolons, CRLF and a BOM. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  // Excel in some regions saves with semicolons.
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const HEADERS: Record<"name" | "phone" | "email" | "notes", string[]> = {
  name: ["name", "full name", "fullname", "client", "client name", "customer", "customer name"],
  phone: ["phone", "mobile", "mobile number", "phone number", "contact", "contact number", "number", "whatsapp"],
  email: ["email", "e-mail", "email address", "mail"],
  notes: ["notes", "note", "remarks", "comment", "comments"],
};

export type ImportClient = { full_name: string; phone: string | null; email: string | null; notes: string | null };
export type SkippedRow = { line: number; reason: string };
export type ImportResult = { valid: ImportClient[]; skipped: SkippedRow[]; error?: string };

/** The 10-digit Indian mobile number inside a messy value like "+91 98765-43210", or null. */
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  return /^[6-9]\d{9}$/.test(ten) && (digits.length === 10 || /^(91|0)/.test(digits.slice(0, digits.length - 10))) ? ten : null;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/[_\s]+/g, " ");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Turns parsed CSV rows into clients to add. Rows that are invalid, or whose phone or email is already known
 * (in the file earlier, or in `existing`), are skipped with a reason. Phones are stored as 10 digits.
 */
export function mapClientRows(rows: string[][], existing: { phones: Iterable<string>; emails: Iterable<string> } = { phones: [], emails: [] }): ImportResult {
  if (rows.length < 2) return { valid: [], skipped: [], error: "The file needs a header row and at least one client." };
  const header = rows[0].map(norm);
  const col = (k: keyof typeof HEADERS) => header.findIndex((h) => HEADERS[k].includes(h));
  const [iName, iPhone, iEmail, iNotes] = [col("name"), col("phone"), col("email"), col("notes")];
  if (iName < 0) return { valid: [], skipped: [], error: 'Could not find a "Name" column. Add a header row such as: Name, Mobile, Email, Notes.' };
  if (rows.length - 1 > MAX_IMPORT_ROWS) return { valid: [], skipped: [], error: `Please import at most ${MAX_IMPORT_ROWS} clients at a time.` };

  const phones = new Set<string>([...existing.phones].map((p) => normalizePhone(p) ?? p));
  const emails = new Set<string>([...existing.emails].map((e) => e.trim().toLowerCase()));
  const valid: ImportClient[] = [];
  const skipped: SkippedRow[] = [];

  rows.slice(1).forEach((r, idx) => {
    const line = idx + 2;
    const name = (r[iName] ?? "").trim().replace(/\s+/g, " ");
    const rawPhone = iPhone >= 0 ? (r[iPhone] ?? "").trim() : "";
    const rawEmail = iEmail >= 0 ? (r[iEmail] ?? "").trim().toLowerCase() : "";
    const notes = iNotes >= 0 ? (r[iNotes] ?? "").trim().slice(0, 2000) : "";
    if (name.length < 2) return skipped.push({ line, reason: "Name is missing" });
    if (name.length > 80) return skipped.push({ line, reason: "Name is too long" });
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    if (rawPhone && !phone) return skipped.push({ line, reason: "Mobile number is not a valid 10-digit number" });
    if (rawEmail && !EMAIL.test(rawEmail)) return skipped.push({ line, reason: "Email is not valid" });
    if (!phone && !rawEmail) return skipped.push({ line, reason: "Needs a mobile number or an email" });
    if (phone && phones.has(phone)) return skipped.push({ line, reason: "Mobile number already exists" });
    if (rawEmail && emails.has(rawEmail)) return skipped.push({ line, reason: "Email already exists" });
    if (phone) phones.add(phone);
    if (rawEmail) emails.add(rawEmail);
    valid.push({ full_name: name, phone, email: rawEmail || null, notes: notes || null });
  });
  return { valid, skipped };
}

export const SAMPLE_CLIENTS_CSV = "Name,Mobile,Email,Notes\nPriya Sharma,98765 43210,priya@example.com,Prefers evening slots\nNeha Verma,+91 91234 56780,,Allergic to ammonia\n";
