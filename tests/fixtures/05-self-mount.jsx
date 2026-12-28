import { createRoot } from "react-dom/client";

function SelfMountedBanner() {
  return (
    <section className="p-6">
      <h1 className="text-lg font-semibold">Self-Mounted JSX Artifact</h1>
      <p className="mt-1 text-sm text-slate-600">Mounted directly without module exports.</p>
    </section>
  );
}

const el = document.getElementById("root");
if (el) {
  createRoot(el).render(<SelfMountedBanner />);
}
