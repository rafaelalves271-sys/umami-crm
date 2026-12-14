/** Resposta de download de um JSON, sem cache (dados pessoais). */
export function baixarJson(dados: unknown, nomeArquivo: string) {
  return new Response(JSON.stringify(dados, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nomeArquivo.replace(/[^a-z0-9._-]/gi, "-")}"`,
      "Cache-Control": "no-store",
    },
  });
}
