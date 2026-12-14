import { type NextRequest } from "next/server";
import { exigirAdmin } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { buscarTitular, registrarAuditoria } from "@/lib/privacidade-servidor";
import { VERSAO_POLITICA } from "@/lib/privacidade";
import { baixarJson } from "@/lib/download";

/** Exporta tudo o que o CRM guarda sobre uma pessoa, achada por e-mail ou telefone. Só administrador. */
export async function GET(request: NextRequest) {
  await exigirAdmin();
  const termo = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 200);
  const achados = await buscarTitular(createAdminClient(), termo);
  if (!achados) return Response.json({ erro: "Informe um e-mail ou telefone." }, { status: 400 });
  await registrarAuditoria(await createClient(), "exportacao", "titular", null, "Exportação de dados de titular pela busca de privacidade");
  return baixarJson(
    { gerado_em: new Date().toISOString(), versao_politica: VERSAO_POLITICA, controlador: "Umami Estúdio Criativo", busca: termo, ...achados },
    `dados-titular-${new Date().toISOString().slice(0, 10)}.json`,
  );
}
