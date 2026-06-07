"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/auth.store";
import { api } from "@/lib/api";

interface Wallet {
  id: string;
  name: string;
  description: string;
  status: string;
}

export default function WalletsPage() {
  const user = useAuthStore((s) => s.user);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const createWallet = async () => {
    if (!user?.tenantId || !newName.trim()) return;
    try {
      const { data } = await api.post(`/companies/${user.tenantId}/wallets`, {
        name: newName,
        description: newDesc,
      });
      setWallets((w) => [data, ...w]);
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!user?.tenantId) return;
    api
      .get(`/companies/${user.tenantId}/wallets`)
      .then((res) => setWallets(res.data))
      .catch(() => setWallets([]))
      .finally(() => setLoading(false));
  }, [user?.tenantId]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Carteiras</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
        >
          Nova carteira
        </button>
      </div>
      {showCreate && (
        <div className="mb-6 p-4 border rounded-xl bg-white">
          <input
            type="text"
            placeholder="Nome"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full max-w-md px-4 py-2 border rounded mb-2"
          />
          <input
            type="text"
            placeholder="Descrição"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full max-w-md px-4 py-2 border rounded mb-2"
          />
          <div className="flex gap-2">
            <button
              onClick={createWallet}
              className="px-4 py-2 bg-blue-600 text-white rounded"
            >
              Criar
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 border rounded"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      {loading ? (
        <p className="text-slate-500">Carregando...</p>
      ) : wallets.length === 0 ? (
        <p className="text-slate-500">Nenhuma carteira cadastrada.</p>
      ) : (
        <div className="grid gap-4">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="p-4 bg-white rounded-xl border border-slate-200 flex justify-between items-center"
            >
              <div>
                <h3 className="font-medium">{w.name}</h3>
                <p className="text-sm text-slate-500">{w.description}</p>
                <span className="inline-block mt-2 px-2 py-1 text-xs bg-slate-100 rounded">
                  {w.status}
                </span>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/wallets/${w.id}/import`}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                >
                  Importar
                </Link>
                <Link
                  href={`/wallets/${w.id}/settings`}
                  className="px-4 py-2 border rounded-lg text-sm hover:bg-slate-50"
                >
                  Régua
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
