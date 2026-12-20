"use client";

import { SAMPLE_CLIENTS_CSV } from "@app/core";
import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Sheet } from "@/components/sheet";
import { Alert, Button, Field } from "@/components/ui";
import { importClients } from "./import-actions";

export function ImportClientsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="h-4 w-4" /> Import
      </Button>
      {open && (
        <Sheet title="Import clients" onClose={() => setOpen(false)}>
          <ImportForm onClose={() => setOpen(false)} />
        </Sheet>
      )}
    </>
  );
}

function downloadSample() {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + SAMPLE_CLIENTS_CSV], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "glamora-clients-sample.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function ImportForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [checked, setChecked] = useState("");
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof importClients>>, form: FormData) => {
    const res = await importClients(prev, form);
    setChecked(String(form.get("csv") ?? ""));
    return res;
  }, undefined);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setCsv(await f.text());
  }

  // Results only apply to the file they were produced from; choosing another file hides them.
  const fresh = checked === csv;
  const preview = fresh ? state?.preview : undefined;
  if (state?.added !== undefined) {
    return (
      <div className="space-y-4">
        <Alert tone="green">
          Added {state.added} client{state.added === 1 ? "" : "s"}.{state.skippedCount ? ` ${state.skippedCount} row${state.skippedCount === 1 ? " was" : "s were"} skipped.` : ""}
        </Alert>
        <Button onClick={() => { onClose(); router.refresh(); }}>Done</Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-neutral-600">
        Upload a CSV with a header row: <b>Name</b>, <b>Mobile</b>, <b>Email</b> and <b>Notes</b> (Name plus a mobile or an email is enough). In Excel or Google Sheets, use Save as CSV.
      </p>
      <button type="button" onClick={downloadSample} className="text-sm font-medium text-brand-700 hover:underline">
        Download a sample file
      </button>
      <Field label="CSV file">
        <input type="file" accept=".csv,text/csv" onChange={onFile} className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700" />
      </Field>
      <input type="hidden" name="csv" value={csv} />
      {fresh && state?.error && <Alert>{state.error}</Alert>}
      {preview && (
        <div className="space-y-2 rounded-xl bg-neutral-50 p-4 text-sm ring-1 ring-neutral-200">
          <p className="font-semibold">{preview.toAdd} new client{preview.toAdd === 1 ? "" : "s"} will be added.</p>
          {preview.sample.length > 0 && <ul className="list-disc pl-5 text-neutral-600">{preview.sample.map((s) => <li key={s}>{s}</li>)}</ul>}
          {preview.skipped.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium text-amber-800">{preview.skipped.length} row{preview.skipped.length === 1 ? "" : "s"} will be skipped</summary>
              <ul className="mt-1 list-disc pl-5 text-neutral-600">
                {preview.skipped.map((s) => <li key={s.line}>Line {s.line}: {s.reason}</li>)}
              </ul>
            </details>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant={preview?.toAdd ? "outline" : "primary"} disabled={pending || !csv}>
          {pending ? "Checking…" : preview ? "Check again" : "Check file"}
        </Button>
        {!!preview?.toAdd && (
          <Button type="submit" name="commit" value="1" disabled={pending}>
            {pending ? "Importing…" : `Import ${preview.toAdd}`}
          </Button>
        )}
      </div>
      {fileName && <p className="text-xs text-neutral-500">Selected: {fileName}</p>}
    </form>
  );
}
