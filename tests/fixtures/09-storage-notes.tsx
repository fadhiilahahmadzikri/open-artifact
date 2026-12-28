import { useEffect, useState } from "react";

interface StorageApi {
  get(key: string, shared?: boolean): Promise<{ key: string; value: string; shared: boolean }>;
  set(
    key: string,
    value: string,
    shared?: boolean,
  ): Promise<{ key: string; value: string; shared: boolean }>;
  delete(
    key: string,
    shared?: boolean,
  ): Promise<{ key: string; deleted: boolean; shared: boolean }>;
  list(prefix?: string, shared?: boolean): Promise<{ keys: string[]; shared: boolean }>;
}

declare global {
  interface Window {
    storage?: StorageApi;
  }
}

export default function StorageNotes() {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("Ready");

  useEffect(() => {
    window.storage
      ?.get("draft-note")
      .then((res) => setNote(res.value))
      .catch(() => setStatus("No saved note yet"));
  }, []);

  async function save() {
    if (!window.storage) return;
    await window.storage.set("draft-note", note);
    setStatus("Saved locally");
  }

  return (
    <div className="mx-auto max-w-md space-y-3 p-6">
      <h1 className="text-lg font-semibold">Scratch Notes</h1>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded border border-slate-300 p-2 text-sm"
        rows={3}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void save()}
          className="rounded bg-blue-700 px-3 py-1.5 text-sm text-white"
        >
          Save Note
        </button>
        <span className="text-xs text-slate-600">{status}</span>
      </div>
    </div>
  );
}
