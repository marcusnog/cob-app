"use client";

import { useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function ImportPage() {
  const params = useParams();
  const router = useRouter();
  const walletId = params.id as string;
  const [file, setFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [preview, setPreview] = useState<unknown[][]>([]);
  const [step, setStep] = useState<"upload" | "mapping" | "importing" | "done">("upload");
  const [status, setStatus] = useState({ processedRows: 0, totalRows: 0, successRows: 0 });

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith(".xlsx") || f.name.endsWith(".csv"))) setFile(f);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("walletId", walletId);
    const { data } = await api.post("/imports/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setJobId(data.id);
    setMapping(data.columnMapping ?? {});
    setPreview(data.preview ?? []);
    setStep("mapping");
  };

  const handleConfirmMapping = async () => {
    if (!jobId) return;
    await api.post(`/imports/${jobId}/mapping`, { columnMapping: mapping });
    setStep("importing");
    await api.post(`/imports/${jobId}/confirm`, {});
    const { data } = await api.get(`/imports/${jobId}/status`);
    setStatus({
      processedRows: data.processedRows ?? data.totalRows,
      totalRows: data.totalRows,
      successRows: data.successRows,
    });
    setStep("done");
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Importar planilha</h1>

      {step === "upload" && (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center hover:border-blue-400 transition"
        >
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="hidden"
            id="file"
          />
          <label htmlFor="file" className="cursor-pointer">
            {file ? (
              <p className="text-slate-700">{file.name}</p>
            ) : (
              <p className="text-slate-500">Arraste o arquivo ou clique para selecionar</p>
            )}
          </label>
          <button
            onClick={handleUpload}
            disabled={!file}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
          >
            Enviar
          </button>
        </div>
      )}

      {step === "mapping" && (
        <div className="space-y-4">
          <p className="text-slate-600">Mapeamento das colunas detectadas:</p>
          <div className="bg-white border rounded-xl p-4 space-y-2 max-h-64 overflow-auto">
            {Object.entries(mapping).map(([col, field]) => (
              <div key={col} className="flex items-center gap-4">
                <span className="font-medium w-48 truncate">{col}</span>
                <select
                  value={field ?? ""}
                  onChange={(e) =>
                    setMapping((m) => ({ ...m, [col]: e.target.value || null }))
                  }
                  className="px-2 py-1 border rounded"
                >
                  <option value="">— Ignorar —</option>
                  <option value="cpfCnpj">CPF/CNPJ</option>
                  <option value="name">Nome</option>
                  <option value="email">Email</option>
                  <option value="phone">Telefone</option>
                  <option value="originalAmount">Valor</option>
                  <option value="dueDate">Data vencimento</option>
                </select>
              </div>
            ))}
          </div>
          <div className="text-xs text-slate-500">
            Preview: {preview.length} linhas
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleConfirmMapping}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg"
            >
              Confirmar e importar
            </button>
            <button
              onClick={() => setStep("upload")}
              className="px-6 py-2 border rounded-lg"
            >
              Voltar
            </button>
          </div>
        </div>
      )}

      {step === "importing" && (
        <div className="p-8 text-center">
          <p className="text-slate-600">Importando...</p>
          <div className="mt-4 h-2 bg-slate-200 rounded overflow-hidden max-w-md mx-auto">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${Math.min(100, (status.processedRows / (status.totalRows || 1)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="p-8 bg-green-50 rounded-xl">
          <p className="font-medium text-green-800">Importação concluída!</p>
          <p className="text-green-700 mt-2">
            {status.successRows} devedores importados com sucesso.
          </p>
          <button
            onClick={() => router.push("/debtors")}
            className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg"
          >
            Ver devedores
          </button>
        </div>
      )}
    </div>
  );
}
