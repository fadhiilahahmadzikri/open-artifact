import { Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";

export default function CounterArtifact() {
  const [count, setCount] = useState(0);
  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="text-xl font-semibold text-slate-900">Session Counter</h1>
      <p className="mt-2 text-3xl font-bold text-blue-700" data-testid="count">
        {count}
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setCount((c) => c - 1)}
          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-2 text-sm"
        >
          <Minus className="h-4 w-4" /> Decrease
        </button>
        <button
          type="button"
          onClick={() => setCount((c) => c + 1)}
          className="inline-flex items-center gap-1 rounded bg-blue-700 px-3 py-2 text-sm text-white"
        >
          <Plus className="h-4 w-4" /> Increase
        </button>
        <button
          type="button"
          onClick={() => setCount(0)}
          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-2 text-sm"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}
