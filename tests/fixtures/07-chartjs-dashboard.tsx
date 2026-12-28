import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from "chart.js";
import { useEffect, useRef } from "react";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

export default function ChartJsDashboard() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const instance = new Chart(canvas, {
      type: "bar",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu"],
        datasets: [{ label: "Completed", data: [4, 7, 5, 9], backgroundColor: "#1d4ed8" }],
      },
      options: { responsive: true, animation: false },
    });
    return () => instance.destroy();
  }, []);

  return (
    <div className="mx-auto max-w-xl p-6">
      <h1 className="mb-3 text-lg font-semibold">Weekly Output</h1>
      <canvas ref={canvasRef} width={500} height={240} />
    </div>
  );
}
