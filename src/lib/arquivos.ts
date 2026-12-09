import "server-only";
import { createClient } from "./supabase/server";

/** Links temporários (1 hora) para arquivos privados do Storage. A RLS decide quem pode gerar. */
export async function linksAssinados(bucket: "artes" | "relatorios", caminhos: string[]) {
  if (caminhos.length === 0) return {} as Record<string, string>;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(caminhos, 3600);
  const mapa: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) mapa[item.path] = item.signedUrl;
  return mapa;
}
