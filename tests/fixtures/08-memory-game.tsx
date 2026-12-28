import { useState } from "react";

const SYMBOLS = ["A", "A", "B", "B", "C", "C"];

export default function MemoryBoard() {
  const [revealed, setRevealed] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  function handlePick(index: number) {
    if (matched.includes(index) || revealed.includes(index)) return;
    const next = [...revealed, index];
    if (next.length === 2) {
      const [first, second] = next;
      if (first !== undefined && second !== undefined && SYMBOLS[first] === SYMBOLS[second]) {
        setMatched((m) => [...m, first, second]);
        setRevealed([]);
      } else {
        setRevealed(next);
      }
      return;
    }
    setRevealed([index]);
  }

  return (
    <div className="mx-auto max-w-sm p-6">
      <h1 className="text-lg font-semibold">Memory Pairs</h1>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {SYMBOLS.map((sym, idx) => {
          const open = matched.includes(idx) || revealed.includes(idx);
          return (
            <button
              key={`${sym}-${idx}`}
              type="button"
              onClick={() => handlePick(idx)}
              className="h-14 rounded border border-slate-300 text-lg font-bold"
            >
              {open ? sym : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
