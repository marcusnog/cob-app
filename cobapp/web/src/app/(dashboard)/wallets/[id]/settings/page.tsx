"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";

interface BillingStep {
  order: number;
  triggerDays: number;
  channels: string[];
  template: string;
  useAI: boolean;
  assignToAgent: boolean;
}

export default function WalletSettingsPage() {
  const params = useParams();
  const walletId = params.id as string;
  const [rule, setRule] = useState<{ name?: string; steps?: BillingStep[] }>({ steps: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/billing/rules/${walletId}`)
      .then((res) => setRule(res.data ?? { steps: [] }))
      .catch(() => setRule({ steps: [] }))
      .finally(() => setLoading(false));
  }, [walletId]);

  const addStep = () => {
    setRule((r) => ({
      ...r,
      steps: [
        ...(r.steps ?? []),
        {
          order: (r.steps?.length ?? 0) + 1,
          triggerDays: 1,
          channels: ["EMAIL"],
          template: "default",
          useAI: true,
          assignToAgent: false,
        },
      ],
    }));
  };

  const saveRule = async () => {
    await api.post("/billing/rules", {
      walletId,
      name: rule.name ?? "Régua principal",
      steps: rule.steps ?? [],
    });
  };

  if (loading) return <p className="text-slate-500">Carregando...</p>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Régua de cobrança</h1>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Nome</label>
          <input
            type="text"
            value={rule.name ?? ""}
            onChange={(e) => setRule((r) => ({ ...r, name: e.target.value }))}
            className="w-full max-w-md px-4 py-2 border rounded-lg"
          />
        </div>
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium">Steps</label>
            <button
              onClick={addStep}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm"
            >
              Adicionar step
            </button>
          </div>
          <div className="space-y-2">
            {(rule.steps ?? []).map((step, i) => (
              <div
                key={i}
                className="p-4 border rounded-lg bg-white flex gap-4 items-center"
              >
                <input
                  type="number"
                  value={step.triggerDays}
                  onChange={(e) => {
                    const steps = [...(rule.steps ?? [])];
                    steps[i] = { ...step, triggerDays: +e.target.value };
                    setRule((r) => ({ ...r, steps }));
                  }}
                  className="w-20 px-2 py-1 border rounded"
                />
                <span className="text-slate-600">dias após vencimento</span>
                <select
                  value={step.channels?.[0] ?? "EMAIL"}
                  onChange={(e) => {
                    const steps = [...(rule.steps ?? [])];
                    steps[i] = { ...step, channels: [e.target.value] };
                    setRule((r) => ({ ...r, steps }));
                  }}
                  className="px-2 py-1 border rounded"
                >
                  <option value="EMAIL">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={step.useAI ?? false}
                    onChange={(e) => {
                      const steps = [...(rule.steps ?? [])];
                      steps[i] = { ...step, useAI: e.target.checked };
                      setRule((r) => ({ ...r, steps }));
                    }}
                  />
                  <span className="ml-2 text-sm">Usar IA</span>
                </label>
              </div>
            ))}
          </div>
        </div>
        <button
          onClick={saveRule}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg"
        >
          Salvar
        </button>
      </div>
    </div>
  );
}
