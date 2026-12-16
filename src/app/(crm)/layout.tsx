import Link from "next/link";
import { sair } from "./actions";

export default function LayoutCrm({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="nao-imprimir border-b bg-white">
        <nav className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-3 text-sm">
          <Link href="/funil" className="font-semibold">
            CRM DigitalFaz
          </Link>
          <Link href="/funil" className="text-neutral-600 hover:text-neutral-900">
            Funil
          </Link>
          <Link href="/leads/novo" className="text-neutral-600 hover:text-neutral-900">
            Novo lead
          </Link>
          <form action={sair} className="ml-auto">
            <button className="text-neutral-500 hover:text-neutral-900">Sair</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
