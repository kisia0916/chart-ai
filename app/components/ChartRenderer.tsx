"use client";

import React from "react";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title as ChartTitle,
  SubTitle as ChartSubtitle,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  ChartTitle,
  ChartSubtitle
);

export type ChartItem = {
  X: string | number;
  Y: number;
  name?: string;
};

export type ChartPayload = {
  title: string;
  type: "bar" | "pie" | "bar-horizontal";
  data: ChartItem[];
  unit?: string;
  source?: string | { text: string; url?: string };
};

type Props = {
  payload: ChartPayload;
  className?: string;
};

function toColors(n: number, type: ChartPayload["type"]) {
  if (type === "pie") {
    // Colorblind-friendly, high-contrast palette (Tableau 10 + Okabe-Ito)
    const palette = [
      // Tableau 10
      "#4E79A7", "#F28E2B", "#E15759", "#76B7B2", "#59A14F",
      "#EDC948", "#B07AA1", "#FF9DA7", "#9C755F", "#BAB0AC",
      // Okabe-Ito
      "#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2",
      "#D55E00", "#CC79A7", "#999999",
    ];
    const bg = Array.from({ length: n }, (_, i) => palette[i % palette.length]);
    const border = bg.slice();
    return { bg, border };
  }
  // Bars: keep single deep blue
  const base = "#2563EB"; // deep blue
  const bg = Array.from({ length: n }, () => base);
  const border = Array.from({ length: n }, () => base);
  return { bg, border };
}

const ChartRenderer = React.forwardRef<ChartJS | null, Props>(
  function ChartRenderer({ payload, className }: Props, ref) {
  const labels = payload.data.map((d) => (d.name ? String(d.name) : String(d.X)));
  const values = payload.data.map((d) => d.Y);
  const colors = toColors(values.length, payload.type);

  const isHorizontal = payload.type === "bar-horizontal";
  const sourceText = typeof payload.source === "string" ? payload.source : payload.source?.text;
  const unit = payload.unit?.trim();
  const commonOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: { left: 32, right: 32, top: 12, bottom: 12 },
    },
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: "#111827",
          font: { size: 13, weight: "bold" },
        },
      },
      title: {
        display: !!payload.title,
        text: payload.title,
        color: "#111827",
        font: { size: 16, weight: "bold" },
      },
      subtitle: {
        display: !!sourceText,
        text: sourceText ? `出典: ${sourceText}` : "",
        color: "#6B7280",
        font: { size: 11 },
        align: "end" as const,
        padding: { top: 8 },
      },
      tooltip: {
        enabled: true,
        callbacks: {
          title: (items: any[]) => {
            const i = items[0];
            const dataIndex = i.dataIndex as number;
            const raw = payload.data[dataIndex];
            return raw?.name ?? String(raw?.X ?? "");
          },
          label: (ctx: any) => {
            const dataIndex = ctx.dataIndex as number;
            const raw = payload.data[dataIndex];
            const x = raw?.X ?? "";
            const y = raw?.Y ?? "";
            return `X: ${x}, Y: ${y}${unit ? ` ${unit}` : ""}`;
          },
        },
      },
    },
    indexAxis: isHorizontal ? "y" : "x",
    scales: {
      x: {
        ticks: { color: "#111827", font: { size: 12, weight: "bold" } },
        title: unit && isHorizontal ? { display: true, text: unit, color: "#111827", font: { size: 12, weight: "bold" } } : undefined,
      },
      y: {
        ticks: { color: "#111827", font: { size: 12, weight: "bold" } },
        title: unit && !isHorizontal ? { display: true, text: unit, color: "#111827", font: { size: 12, weight: "bold" } } : undefined,
      },
    },
  };

  // white background for screen and exported image
  const whiteBgPlugin = {
    id: "white-bg",
    beforeDraw: (chart: any) => {
      const { ctx, width, height } = chart;
      ctx.save();
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    },
  } as const;

  if (payload.type === "bar") {
    const data = {
      labels,
      datasets: [
        {
          label: payload.title || "",
          data: values,
          backgroundColor: colors.bg.map((c) => c + "CC"),
          borderColor: colors.border,
          borderWidth: 1,
        },
      ],
    };
    return (
      <div className={"w-full " + (className || "")}> 
        <div className="h-[360px]">
          <Bar ref={ref as any} data={data} options={commonOptions} plugins={[whiteBgPlugin]} />
        </div>
        {payload.source && typeof payload.source !== "string" && payload.source.url ? (
          <div className="mt-2 text-xs text-gray-500">
            出典: <a className="underline" href={payload.source.url} target="_blank" rel="noreferrer">{payload.source.text}</a>
          </div>
        ) : sourceText ? (
          <div className="mt-2 text-xs text-gray-500">出典: {sourceText}</div>
        ) : null}
      </div>
    );
  }

  // pie
  const data = {
    labels,
    datasets: [
      {
        label: payload.title || "",
        data: values,
        backgroundColor: colors.bg.map((c) => c + "CC"),
        // White border to separate slices while using varied colors
        borderColor: Array.from({ length: values.length }, () => "#FFFFFF"),
        borderWidth: 2,
      },
    ],
  };
  // For pie charts, do not include axis ticks/scales at all
  const { scales: _omitScales, ...pieOptions } = commonOptions;
  return (
    <div className={"w-full " + (className || "")}> 
      <div className="h-[360px]">
        {payload.type === "pie" ? (
          <Pie ref={ref as any} data={data} options={pieOptions} plugins={[whiteBgPlugin]} />
        ) : (
          <Bar ref={ref as any} data={data} options={commonOptions} plugins={[whiteBgPlugin]} />
        )}
      </div>
      {payload.source && typeof payload.source !== "string" && payload.source.url ? (
        <div className="mt-2 text-xs text-gray-500">
          出典: <a className="underline" href={payload.source.url} target="_blank" rel="noreferrer">{payload.source.text}</a>
        </div>
      ) : sourceText ? (
        <div className="mt-2 text-xs text-gray-500">出典: {sourceText}</div>
      ) : null}
    </div>
  );
}
);

export default ChartRenderer;
