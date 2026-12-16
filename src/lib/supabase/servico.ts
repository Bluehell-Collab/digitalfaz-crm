import { createClient } from "@supabase/supabase-js";
import { urlSupabase } from "./config";

// Cliente com a chave de serviço: ignora RLS. Usar só no servidor,
// em rotas que não têm usuário logado (ex.: webhook do site).
export function criarClienteServico() {
  const chave = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!chave) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada.");
  return createClient(urlSupabase(), chave, { auth: { persistSession: false, autoRefreshToken: false } });
}
