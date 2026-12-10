import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { enviarLembretePagamento, gerarMensalidades } from "@/lib/pagamentos";
import { hojeIsoData } from "@/lib/rotulos";

export const dynamic = "force-dynamic";

/**
 * Chamado todo dia pela Vercel (vercel.json → crons), às 8h de Brasília.
 * 1. Cria as mensalidades do mês a partir dos contratos ativos (se ainda não existirem).
 * 2. Envia o e-mail de lembrete aos clientes com pagamento vencendo hoje e ainda não pago.
 * Protegido pela variável CRON_SECRET: a Vercel envia "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: NextRequest) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return Response.json({ erro: "Não autorizado" }, { status: 401 });
  }

  const admin = createAdminClient();
  const hoje = hojeIsoData();
  const mensalidadesCriadas = await gerarMensalidades(hoje.slice(0, 7), admin);

  const { data: vencendo } = await admin
    .from("pagamentos_clientes")
    .select("id")
    .eq("vencimento", hoje)
    .is("pago_em", null)
    .is("lembrete_enviado_em", null)
    .eq("enviar_lembrete", true);

  const resultados = [];
  for (const p of vencendo ?? []) {
    resultados.push({ id: p.id, ...(await enviarLembretePagamento(p.id, admin)) });
  }
  return Response.json({ hoje, mensalidadesCriadas, lembretes: resultados });
}
