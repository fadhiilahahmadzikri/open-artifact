import _ from "lodash";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const rawRows = [
  { region: "North", quarter: "Q1", revenue: 120 },
  { region: "North", quarter: "Q2", revenue: 180 },
  { region: "South", quarter: "Q1", revenue: 90 },
  { region: "South", quarter: "Q2", revenue: 145 },
];

export default function SalesChart() {
  const byRegion = _.chain(rawRows)
    .groupBy("region")
    .map((items, region) => ({ region, total: _.sumBy(items, "revenue") }))
    .value();

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-lg font-semibold">Revenue by Region</h1>
      <div className="h-64 w-full rounded border border-slate-200 p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={byRegion}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="region" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="total" fill="#1d4ed8" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
