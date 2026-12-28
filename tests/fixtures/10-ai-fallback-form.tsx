import { useState } from "react";

declare global {
  interface Window {
    claude?: {
      complete(prompt: string): Promise<string>;
    };
  }
}

export default function AiPromptForm() {
  const [prompt, setPrompt] = useState("Summarize Q1 metrics");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const result = await window.claude?.complete(prompt);
      setReply(result ?? "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-md space-y-3 p-6">
      <h1 className="text-lg font-semibold">Assistant Prompt</h1>
      <input
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
      />
      <button type="submit" className="rounded bg-blue-700 px-4 py-2 text-sm text-white">
        Run Completion
      </button>
      {reply && <p className="text-sm text-slate-800">{reply}</p>}
      {error && (
        <p
          role="alert"
          className="rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900"
        >
          {error}
        </p>
      )}
    </form>
  );
}
