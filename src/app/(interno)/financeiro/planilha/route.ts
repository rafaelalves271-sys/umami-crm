import { type NextRequest } from "next/server";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FORMAS_PAGAMENTO, lerEscopo, lerMes, limitesMes } from "@/lib/rotulos";

/** Planilha (CSV para Excel / Google Planilhas) com os gastos do mês (empresa ou pessoal). Só para o administrador. */
export async function GET(request: NextRequest) {
  await exigirAdmin();
  const mes = lerMes(request.nextUrl.searchParams.get("mes"));
  const escopo = lerEscopo(request.nextUrl.searchParams.get("aba"));
  const { inicio, fim } = limitesMes(mes);
  const supabase = await createClient();
  const [{ data: gastos }, { data: categorias }] = await Promise.all([
    supabase.from("gastos").select("*").eq("escopo", escopo).gte("data", inicio).lte("data", fim).order("data"),
    supabase.from("categorias_gasto").select("id, nome").eq("escopo", escopo),
  ]);
  const nomeCat = new Map((categorias ?? []).map((c) => [c.id as string, c.nome as string]));

  const cel = (v: unknown) => {
    const s = String(v ?? "");
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const linhas = [
    ["Data", "Descrição", "Categoria", "Valor (R$)", "Forma de pagamento", "Fixo", "Pago", "Observações"],
    ...(gastos ?? []).map((g) => [
      String(g.data).split("-").reverse().join("/"),
      g.descricao,
      g.categoria_id ? nomeCat.get(g.categoria_id) ?? "" : "Sem categoria",
      Number(g.valor).toFixed(2).replace(".", ","),
      g.forma_pagamento ? FORMAS_PAGAMENTO[g.forma_pagamento] ?? g.forma_pagamento : "",
      g.fixo ? "Sim" : "Não",
      g.pago ? "Sim" : "Não",
      g.observacoes,
    ]),
  ];
  const total = (gastos ?? []).reduce((s, g) => s + Number(g.valor), 0);
  linhas.push(["", "Total", "", total.toFixed(2).replace(".", ","), "", "", "", ""]);

  const csv = "﻿" + linhas.map((l) => l.map(cel).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${escopo === "pessoal" ? "despesas-pessoais" : "gastos-empresa"}-${mes}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
