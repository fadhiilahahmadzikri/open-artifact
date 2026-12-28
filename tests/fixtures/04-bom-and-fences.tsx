```tsx
import { format } from "d3";
import { useState } from "react";

const formatCurrency = format("$,.0f");

export default function FencedMetric() {
  const [amount, setAmount] = useState(42500);
  return (
    <div className="p-6">
      <h1 className="text-lg font-semibold">Normalized Artifact</h1>
      <p className="mt-2 text-2xl font-bold" data-testid="formatted">
        {formatCurrency(amount)}
      </p>
      <button
        type="button"
        onClick={() => setAmount((v) => v + 500)}
        className="mt-3 rounded bg-slate-900 px-3 py-1.5 text-sm text-white"
      >
        Add 500
      </button>
    </div>
  );
}
```;
