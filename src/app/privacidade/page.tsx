import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CONTROLADOR, DIAS_LINK_PUBLICO, PRAZOS, VERSAO_POLITICA } from "@/lib/privacidade";
import { formatarData } from "@/lib/rotulos";
import { BotaoPreferenciasCookies } from "@/components/ConsentimentoCookies";

export const metadata: Metadata = {
  title: "Política de Privacidade · Umami",
  description: "Como a Umami Estúdio Criativo trata os seus dados pessoais, de acordo com a LGPD.",
};

/**
 * Política de Privacidade (LGPD, arts. 6º, 9º e 18). Pública, sem login.
 * Os dados da empresa vêm de src/lib/privacidade.ts. Revise o texto com o seu advogado antes de publicar.
 */
export default function PoliticaDePrivacidade() {
  const c = CONTROLADOR;
  return (
    <main className="min-h-dvh bg-marfim text-preto">
      <section className="bg-preto px-6 py-10 text-marfim">
        <div className="mx-auto max-w-3xl">
          <Link href="/"><Image src="/marca/monograma-marfim.png" alt="Umami Estúdio Criativo" width={56} height={72} className="mb-6 h-14 w-auto select-none" priority /></Link>
          <h1 className="text-3xl leading-tight font-extrabold">Política de Privacidade</h1>
          <p className="mt-2 text-marfim/70">Atualizada em {formatarData(VERSAO_POLITICA)}</p>
        </div>
      </section>

      <article className="mx-auto max-w-3xl space-y-8 px-6 py-10 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-2 [&_table]:w-full [&_td]:border-t [&_td]:border-linha [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-3 [&_th]:text-left">
        <section>
          <p>
            Esta política explica como a <b>{c.nomeFantasia}</b> coleta, usa, guarda e protege dados pessoais no nosso site, no
            CRM e na área do cliente, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).
          </p>
        </section>

        <section>
          <h2>1. Quem é o responsável pelos seus dados</h2>
          <p>
            O controlador dos dados é {c.razaoSocial}, nome fantasia {c.nomeFantasia}, CNPJ {c.cnpj}, com endereço em {c.endereco}.
          </p>
          <p>
            Canal de privacidade e encarregado (DPO): {c.encarregado}, e-mail <b>{c.emailPrivacidade}</b>, WhatsApp {c.whatsapp}.
          </p>
        </section>

        <section>
          <h2>2. Quais dados coletamos</h2>
          <ul>
            <li><b>Contato comercial:</b> nome, cargo, WhatsApp, e-mail e cidade de quem fala com a gente pelo restaurante.</li>
            <li><b>Dados do restaurante:</b> nome, Instagram, iFood, site e informações do briefing (cardápio, público, estilo de fotos e vídeos).</li>
            <li><b>Login na área do cliente:</b> nome, e-mail e senha (a senha fica criptografada; nem a nossa equipe consegue ver).</li>
            <li><b>Contrato e pagamentos:</b> pacote contratado, valores, vencimentos e datas de pagamento.</li>
            <li><b>Conteúdo:</b> fotos, vídeos, artes e relatórios produzidos para o restaurante. Fotos podem mostrar a imagem de pessoas da equipe do restaurante.</li>
            <li><b>Histórico de atendimento:</b> anotações de reuniões e conversas, aprovações de artes e pedidos feitos na área do cliente.</li>
            <li><b>Dados técnicos:</b> cookies de sessão do login, registros de acesso e um código gerado a partir do IP de quem envia o briefing público (usado só para barrar robôs; não guardamos o IP).</li>
          </ul>
          <p>Não pedimos dados sensíveis (saúde, religião, biometria etc.) nem CPF. Nossos serviços não são voltados a menores de 18 anos.</p>
        </section>

        <section>
          <h2>3. Para que usamos e com qual base legal</h2>
          <table>
            <thead><tr><th>Finalidade</th><th>Base legal (LGPD, art. 7º)</th></tr></thead>
            <tbody>
              <tr><td>Responder contatos, enviar propostas e preparar sessões avulsas pelo briefing</td><td>Procedimentos preliminares a um contrato (inciso V)</td></tr>
              <tr><td>Prestar os serviços contratados: produção, aprovação de artes, entregas, relatórios e área do cliente</td><td>Execução de contrato (inciso V)</td></tr>
              <tr><td>Emitir cobranças, lembretes de vencimento e guardar registros fiscais</td><td>Execução de contrato e cumprimento de obrigação legal (incisos V e II)</td></tr>
              <tr><td>Segurança do sistema, prevenção de fraude e de robôs, registro de acessos</td><td>Legítimo interesse e obrigação legal (incisos IX e II; Marco Civil da Internet)</td></tr>
              <tr><td>Retomar o contato com quem já demonstrou interesse nos nossos serviços</td><td>Legítimo interesse (inciso IX), sempre com opção de não receber mais</td></tr>
              <tr><td>Enviar novidades, dicas e ofertas</td><td>Consentimento (inciso I), que pode ser revogado a qualquer momento</td></tr>
              <tr><td>Medir visitas ao site e anúncios (Google Analytics, Meta Pixel), quando usados</td><td>Consentimento pelo aviso de cookies (inciso I)</td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h2>4. Com quem compartilhamos</h2>
          <p>Não vendemos dados pessoais. Compartilhamos só com fornecedores que operam o serviço para nós, dentro do necessário:</p>
          <ul>
            <li><b>Supabase</b>: banco de dados, login e armazenamento de arquivos.</li>
            <li><b>Vercel</b>: hospedagem do site e do CRM.</li>
            <li><b>Resend</b>: envio dos e-mails de aviso (artes para aprovar, entregas, relatórios e lembretes de pagamento).</li>
            <li><b>Google</b>: pastas do Google Drive usadas em entregas e, se você aceitar os cookies, o Google Analytics.</li>
            <li><b>Meta</b>: WhatsApp para atendimento e, se você aceitar os cookies, o Meta Pixel.</li>
            <li>Contabilidade e autoridades públicas, quando a lei exigir.</li>
          </ul>
          <p>
            Alguns desses fornecedores guardam dados em servidores fora do Brasil, principalmente nos Estados Unidos. Nesses casos, a
            transferência segue o art. 33 da LGPD, com cláusulas contratuais de proteção de dados oferecidas por esses fornecedores.
          </p>
        </section>

        <section>
          <h2>5. Por quanto tempo guardamos</h2>
          <table>
            <thead><tr><th>Dado</th><th>Prazo</th></tr></thead>
            <tbody>
              <tr><td>Clientes ativos</td><td>Enquanto durar o contrato</td></tr>
              <tr><td>Clientes que encerraram o contrato</td><td>{PRAZOS.clienteInativoAnos} anos após o encerramento; depois são anonimizados automaticamente</td></tr>
              <tr><td>Contratos e pagamentos</td><td>{PRAZOS.pagamentoAnos} anos (prazo fiscal), sem o nome após a anonimização</td></tr>
              <tr><td>Contatos que não viraram clientes (leads, briefings e propostas)</td><td>{PRAZOS.leadParadoAnos} anos sem movimentação; depois são apagados</td></tr>
              <tr><td>Registro de acessos e alterações (log de auditoria)</td><td>{PRAZOS.auditoriaAnos} anos</td></tr>
              <tr><td>Código do IP do briefing público</td><td>{PRAZOS.ipBriefingDias} dias</td></tr>
              <tr><td>Links públicos de fotos e relatórios</td><td>Expiram em {DIAS_LINK_PUBLICO} dias</td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h2>6. Seus direitos</h2>
          <p>Pelo art. 18 da LGPD, você pode, a qualquer momento e de graça:</p>
          <ul>
            <li>confirmar se tratamos seus dados e ter acesso a eles;</li>
            <li>corrigir dados incompletos, errados ou desatualizados;</li>
            <li>pedir anonimização, bloqueio ou exclusão de dados desnecessários ou tratados em desacordo com a lei;</li>
            <li>pedir a portabilidade dos dados para outro fornecedor;</li>
            <li>saber com quem compartilhamos seus dados;</li>
            <li>revogar o consentimento e pedir a exclusão dos dados tratados com base nele;</li>
            <li>se opor a um tratamento feito com base em legítimo interesse;</li>
            <li>reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em gov.br/anpd.</li>
          </ul>
          <p>
            Clientes com login podem baixar os dados e fazer pedidos em <Link className="font-bold text-vermelho underline" href="/portal/meus-dados">Área do cliente &gt; Meus dados</Link>.
            Qualquer pessoa pode escrever para <b>{c.emailPrivacidade}</b>. Respondemos em até 15 dias. Podemos pedir uma confirmação de
            identidade antes de entregar ou apagar dados. Alguns dados precisam ser mantidos por obrigação legal, mesmo após um pedido de exclusão.
          </p>
        </section>

        <section>
          <h2>7. Cookies</h2>
          <p>
            Usamos <b>cookies essenciais</b> para manter você conectado na área do cliente e lembrar a sua escolha sobre cookies. Eles não podem ser desligados,
            porque o sistema não funciona sem eles.
          </p>
          <p>
            Cookies de <b>estatística</b> (Google Analytics) e de <b>marketing</b> (Meta Pixel) só são carregados se você aceitar no aviso de cookies.
            Você pode mudar de ideia quando quiser.
          </p>
          <BotaoPreferenciasCookies />
        </section>

        <section>
          <h2>8. Segurança</h2>
          <p>
            Os dados trafegam com criptografia (HTTPS) e ficam em banco com regras de acesso por usuário: cada cliente só vê os dados do próprio restaurante e
            só a administração vê valores e pagamentos. Registramos quem cria, altera, exclui ou exporta dados pessoais. Links públicos de fotos e
            relatórios são secretos e expiram. Em caso de incidente de segurança que possa trazer risco ou dano relevante, avisaremos a ANPD e as pessoas afetadas.
          </p>
        </section>

        <section>
          <h2>9. Mudanças nesta política</h2>
          <p>Podemos atualizar esta política. A data da versão em vigor fica no topo da página e mudanças importantes serão comunicadas aos clientes.</p>
        </section>

        <p className="pt-4 text-center text-xs text-cinza">{c.nomeFantasia} · Fotografia, vídeo e marketing para restaurantes</p>
      </article>
    </main>
  );
}
