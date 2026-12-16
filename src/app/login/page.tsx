import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

async function entrar(form: FormData) {
  "use server";
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("senha") ?? ""),
  });
  if (error) {
    console.error("Falha no login:", error.status, error.code, error.message);
    redirect(`/login?erro=${encodeURIComponent(error.code ?? error.message ?? "desconhecido")}`);
  }
  redirect("/funil");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center bg-neutral-50 p-6">
      <form action={entrar} className="w-full max-w-sm space-y-4 rounded-xl border bg-white p-8 shadow-sm">
        <div>
          <h1 className="text-xl font-semibold">CRM DigitalFaz</h1>
          <p className="text-sm text-neutral-500">Entre com o e-mail da equipe.</p>
        </div>
        {erro && (
          <p className="rounded bg-red-50 p-2 text-sm text-red-700">
            {erro === "invalid_credentials"
              ? "E-mail ou senha incorretos."
              : erro === "email_not_confirmed"
                ? "E-mail ainda não confirmado no Supabase."
                : `Não foi possível entrar (${erro}). Confira as chaves do Supabase na Vercel.`}
          </p>
        )}
        <label className="block text-sm">
          E-mail
          <input name="email" type="email" required className="campo" />
        </label>
        <label className="block text-sm">
          Senha
          <input name="senha" type="password" required className="campo" />
        </label>
        <button className="botao w-full">Entrar</button>
      </form>
    </main>
  );
}
