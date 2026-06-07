"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { api } from "@/lib/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface Stats {
  totalPortfolio: number;
  totalRecovered: number;
  recoveryRate: number;
  totalDebtors: number;
  activeNegotiations: number;
  overdueByRange?: Record<string, number>;
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api
      .get("/dashboard/stats")
      .then((res) => setStats(res.data))
      .catch(() => setStats(null));
  }, []);

  const chartData = stats?.overdueByRange
    ? Object.entries(stats.overdueByRange).map(([range, value]) => ({
        range,
        value,
      }))
    : [];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500">Bem-vindo</h3>
          <p className="text-xl font-semibold mt-1">
            {user?.name ?? "Carregando..."}
          </p>
        </div>
        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500">Carteira Total</h3>
          <p className="text-xl font-semibold mt-1">
            R$ {(stats?.totalPortfolio ?? 0).toLocaleString("pt-BR")}
          </p>
        </div>
        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500">Recuperado</h3>
          <p className="text-xl font-semibold mt-1">
            R$ {(stats?.totalRecovered ?? 0).toLocaleString("pt-BR")}
          </p>
        </div>
        <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500">Devedores</h3>
          <p className="text-xl font-semibold mt-1">
            {stats?.totalDebtors ?? 0}
          </p>
        </div>
      </div>
      {chartData.length > 0 && (
        <div className="p-6 bg-white rounded-xl border border-slate-200">
          <h3 className="font-medium mb-4">Aging da carteira</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="range" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
