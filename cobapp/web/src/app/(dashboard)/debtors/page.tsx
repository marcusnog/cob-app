"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth.store";
import { api } from "@/lib/api";

interface Debtor {
  id: string;
  name: string;
  cpfCnpj: string;
  email?: string;
  phone?: string;
  status: string;
  totalDebt: number;
}

export default function DebtorsPage() {
  const user = useAuthStore((s) => s.user);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user?.tenantId) return;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    api
      .get(`/debtors?${params}`)
      .then((res) => setDebtors(res.data.data ?? []))
      .catch(() => setDebtors([]))
      .finally(() => setLoading(false));
  }, [user?.tenantId, search]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Devedores</h1>
      <div className="mb-4">
        <input
          type="text"
          placeholder="Buscar por nome, CPF ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md px-4 py-2 border border-slate-300 rounded-lg"
        />
      </div>
      {loading ? (
        <p className="text-slate-500">Carregando...</p>
      ) : debtors.length === 0 ? (
        <p className="text-slate-500">Nenhum devedor encontrado.</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Nome</th>
                <th className="text-left px-4 py-3 font-medium">CPF/CNPJ</th>
                <th className="text-left px-4 py-3 font-medium">Email</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Dívida</th>
              </tr>
            </thead>
            <tbody>
              {debtors.map((d) => (
                <tr key={d.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">{d.name}</td>
                  <td className="px-4 py-3">{d.cpfCnpj}</td>
                  <td className="px-4 py-3">{d.email ?? "-"}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 text-xs bg-slate-100 rounded">
                      {d.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    R$ {d.totalDebt.toLocaleString("pt-BR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
