import Papa from "papaparse";
import { useMemo } from "react";

const SAMPLE_CSV = "name,role\nAda,Engineer\nGrace,Compiler Author";

export function CsvPreviewer() {
  const parsed = useMemo(
    () => Papa.parse<{ name: string; role: string }>(SAMPLE_CSV, { header: true }),
    [],
  );

  return (
    <div className="p-6">
      <h1 className="text-lg font-semibold">CSV Rows</h1>
      <table className="mt-3 w-full border-collapse border border-slate-300 text-sm">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-3 py-1 text-left">Name</th>
            <th className="border border-slate-300 px-3 py-1 text-left">Role</th>
          </tr>
        </thead>
        <tbody>
          {parsed.data.map((row) => (
            <tr key={row.name}>
              <td className="border border-slate-300 px-3 py-1">{row.name}</td>
              <td className="border border-slate-300 px-3 py-1">{row.role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
