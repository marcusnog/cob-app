"use client";

import { useState } from "react";

export default function NegotiationsPage() {
  const [sessions] = useState<{ id: string; debtorId: string }[]>([]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Painel do Agente</h1>
      <p className="text-slate-600 mb-4">
        Sessões escaladas pela IA aparecerão aqui.
      </p>
      {sessions.length === 0 ? (
        <p className="text-slate-500">Nenhuma sessão em fila.</p>
      ) : (
        <div className="space-y-2">
          {sessions.map((s) => (
            <div key={s.id} className="p-4 border rounded-lg">
              Sessão {s.id}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
