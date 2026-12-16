// Aceita a URL do Supabase mesmo se colada com caminho extra (ex.: .../rest/v1/)
// ou com espaços, e devolve só a origem (https://xxx.supabase.co).
export function urlSupabase(): string {
  const bruta = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  try {
    return new URL(bruta).origin;
  } catch {
    return bruta;
  }
}

export function chaveSupabase(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
}
