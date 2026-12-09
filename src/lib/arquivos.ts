import "server-only";
import { createClient } from "./supabase/server";

/** Links temporários (1 hora) para arquivos privados do Storage. A RLS decide quem pode gerar. */
export async function linksAssinados(bucket: "artes" | "relatorios" | "entregas", caminhos: string[], baixar = false) {
  if (caminhos.length === 0) return {} as Record<string, string>;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrls(caminhos, 3600, baixar ? { download: true } : undefined);
  const mapa: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) mapa[item.path] = item.signedUrl;
  return mapa;
}

export function formatarTamanho(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1).replace(".", ",")} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2).replace(".", ",")} GB`;
}
