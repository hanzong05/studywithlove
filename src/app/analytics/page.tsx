"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Stat } from "@/components/cards";
import { useData } from "@/components/DataProvider";
import { Empty, Header } from "@/components/ui";
import { summarize } from "@/lib/stats";

const SPLIT_COLORS = ["#1f7a58", "#c93d78", "#9a8c94"];

function Chart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card min-w-0">
      <h2 className="mb-2">{title}</h2>
      <div className="h-60"><ResponsiveContainer width="100%" height="100%">{children as React.ReactElement}</ResponsiveContainer></div>
    </section>
  );
}

export default function AnalyticsPage() {
  const { sessions, subjects } = useData();
  if (!sessions.length) return <Empty title="No results to analyse yet"><Link className="btn" href="/review">Start reviewing</Link></Empty>;

  const stats = summarize(sessions, subjects);
  const strongest = stats.bySubject.filter((s) => s.score >= 75);
  const weakest = stats.bySubject.filter((s) => s.score < 75).reverse();
  const list = (items: typeof stats.bySubject, none: string) =>
    items.length ? <ul>{items.map((s) => <li key={s.id}>{s.name}: <strong>{s.score}%</strong> of {s.answered} answers</li>)}</ul> : <p className="muted">{none}</p>;

  return (
    <div className="stack">
      <Header title="Analytics" />
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Average score" value={`${stats.average}%`} />
        <Stat label="Best score" value={`${stats.best}%`} />
        <Stat label="Reviews completed" value={sessions.length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Average score over time">
          <LineChart data={stats.timeline}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={12} /><YAxis domain={[0, 100]} fontSize={12} /><Tooltip />
            <Line dataKey="score" name="Average %" stroke="#c93d78" strokeWidth={2} />
          </LineChart>
        </Chart>
        <Chart title="Study activity">
          <BarChart data={stats.timeline}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip />
            <Bar dataKey="reviews" name="Reviews completed" fill="#8b6fd8" radius={4} />
          </BarChart>
        </Chart>
        <Chart title="Performance per subject">
          <BarChart data={stats.bySubject}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={12} /><YAxis domain={[0, 100]} fontSize={12} /><Tooltip />
            <Bar dataKey="score" name="% correct" fill="#c93d78" radius={4} />
          </BarChart>
        </Chart>
        <Chart title="Correct vs incorrect">
          <PieChart>
            <Pie data={stats.split} dataKey="value" nameKey="name" outerRadius={90} label={({ name, value }) => (value ? `${name}: ${value}` : "")}>
              {stats.split.map((s, i) => <Cell key={s.name} fill={SPLIT_COLORS[i]} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </Chart>
        <section className="card"><h2 className="mb-2">Strongest subjects</h2>{list(strongest, "Reach 75% in a subject to see it here.")}</section>
        <section className="card"><h2 className="mb-2">Needs improvement</h2>{list(weakest, "Nothing below 75%. Nice!")}</section>
      </div>
    </div>
  );
}
