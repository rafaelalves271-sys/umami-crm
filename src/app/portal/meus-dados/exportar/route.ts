import { exigirCliente } from "@/lib/portal";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { exportarDadosCliente, registrarAuditoria } from "@/lib/privacidade-servidor";
import { baixarJson } from "@/lib/download";

/** O próprio cliente baixa os dados do restaurante e do login dele (LGPD, art. 18, II e V). */
export async function GET() {
  const usuario = await exigirCliente();
  // Notas internas da equipe (linha do tempo do funil) ficam de fora; dados pessoais do cliente vão todos.
  const dados = await exportarDadosCliente(createAdminClient(), usuario.cliente_id, false);
  await registrarAuditoria(await createClient(), "exportacao", "clientes", usuario.cliente_id, "Cliente baixou os próprios dados pela área do cliente");
  return baixarJson({ ...dados, seu_login: { nome: usuario.nome, email: usuario.email } }, `meus-dados-umami-${new Date().toISOString().slice(0, 10)}.json`);
}
