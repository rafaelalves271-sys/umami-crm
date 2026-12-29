import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { UUID, conferirPagamento } from "@/lib/cursos";

export const metadata: Metadata = { title: "Obrigado", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Obrigado({ searchParams }: PageProps<"/cursos/obrigado">) {
  const sp = await searchParams;
  const pedidoId = typeof sp.pedido === "string" ? sp.pedido : "";
  if (!UUID.test(pedidoId)) notFound();
  const admin = createAdminClient();
  const ler = () => admin.from("cursos_pedidos").select("id, titulo, status, metodo, aluno_id, produto_id").eq("id", pedidoId).maybeSingle();
  let { data: pedido } = await ler();
  if (!pedido) notFound();

  // Voltando do Mercado Pago: confere o pagamento na hora, sem esperar o aviso automático
  const pagamentoId = typeof sp.payment_id === "string" ? sp.payment_id : typeof sp.collection_id === "string" ? sp.collection_id : "";
  if (pedido.status === "pendente" && pagamentoId) {
    await conferirPagamento(pagamentoId);
    ({ data: pedido } = await ler());
    if (!pedido) notFound();
  }

  const { data: aluno } = await admin.from("cursos_alunos").select("nome, email, token").eq("id", pedido.aluno_id).single();
  const primeiroNome = (aluno?.nome as string | undefined)?.split(" ")[0] ?? "";
  const gratis = pedido.metodo === "gratis";

  return (
    <main className="px-5 py-16">
      <div className="cartao mx-auto max-w-lg space-y-4 p-8 text-center">
        {pedido.status === "pago" ? (
          <>
            <p className="text-5xl">🎉</p>
            <h1 className="text-2xl font-extrabold">{gratis ? `Pronto, ${primeiroNome}!` : `Pagamento aprovado, ${primeiroNome}!`}</h1>
            <p className="text-cinza">
              <strong className="text-preto">{pedido.titulo}</strong> já é seu. Também mandamos o link da sua área do aluno para{" "}
              <strong className="text-preto">{aluno?.email}</strong> (confira o spam, se não aparecer).
            </p>
            {gratis ? (
              <a href={`/cursos/baixar/${pedido.id}`} className="btn-primario w-full py-3 text-base">Baixar o e-book agora</a>
            ) : (
              aluno && <Link href={`/cursos/acesso/${aluno.token}`} className="btn-primario w-full py-3 text-base">Abrir minha área do aluno</Link>
            )}
          </>
        ) : pedido.status === "pendente" ? (
          <>
            <p className="text-5xl">⏳</p>
            <h1 className="text-2xl font-extrabold">Aguardando a confirmação do pagamento</h1>
            <p className="text-cinza">
              Se você pagou com Pix, a confirmação costuma levar poucos segundos. Assim que ela chegar, enviamos o acesso para{" "}
              <strong className="text-preto">{aluno?.email}</strong>.
            </p>
            <Link href={`/cursos/obrigado?pedido=${pedido.id}`} className="btn-secundario w-full">Já paguei, atualizar</Link>
          </>
        ) : (
          <>
            <p className="text-5xl">😕</p>
            <h1 className="text-2xl font-extrabold">{pedido.status === "reembolsado" ? "Este pedido foi reembolsado" : "O pagamento não foi aprovado"}</h1>
            <p className="text-cinza">Você pode tentar de novo com outra forma de pagamento.</p>
            <Link href="/cursos#catalogo" className="btn-primario w-full">Voltar ao catálogo</Link>
          </>
        )}
      </div>
    </main>
  );
}
