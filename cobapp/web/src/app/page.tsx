import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <h1 className="text-3xl font-bold text-slate-900 mb-4">DebtFlow</h1>
      <p className="text-slate-600 mb-8">CRM de Cobranças Inteligente</p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Entrar
        </Link>
        <Link
          href="/register"
          className="px-6 py-3 border border-slate-300 rounded-lg hover:bg-slate-100 transition"
        >
          Cadastrar
        </Link>
      </div>
    </div>
  );
}
