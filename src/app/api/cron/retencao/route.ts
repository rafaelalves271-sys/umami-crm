import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { anonimizarCliente } from "@/lib/privacidade-servidor";
import { PRAZOS } from "@/lib/privacidade";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Rotina mensal de retenção (LGPD, arts. 15 e 16), chamada pela Vercel no dia 1º às 6h de Brasília.
 * 1. Apaga leads parados, limpa códigos de IP antigos, tira o nome de pagamentos antigos e enxuga o log (função aplicar_retencao).
 * 2. Anonimiza os clientes inativos há mais de PRAZOS.clienteInativoAnos anos, apagando também logins e arquivos.
 * Protegido pela variável CRON_SECRET, como o cron de lembretes.
 */
export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return Response.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: resumo, error } = await admin.rpc("aplicar_retencao", {
    p_anos_lead: PRAZOS.leadParadoAnos,
    p_dias_ip: PRAZOS.ipBriefingDias,
    p_anos_pagamento: PRAZOS.pagamentoAnos,
    p_anos_auditoria: PRAZOS.auditoriaAnos,
  });
  if (error) return Response.json({ erro: `Falta rodar o SQL lgpd.sql? ${error.message}` }, { status: 500 });

  const { data: ids } = await admin.rpc("clientes_para_anonimizar", { p_anos: PRAZOS.clienteInativoAnos });
  const anonimizados: { id: string; erro?: string }[] = [];
  for (const id of ((ids ?? []) as string[]).slice(0, 20)) {
    anonimizados.push({ id, ...(await anonimizarCliente(admin, admin, id)) });
  }
  return Response.json({ resumo, anonimizados });
}
