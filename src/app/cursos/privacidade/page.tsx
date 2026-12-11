import type { Metadata } from "next";
import { TextoLegal } from "../TextoLegal";

export const metadata: Metadata = { title: "Política de privacidade" };

export default function Privacidade() {
  return (
    <TextoLegal titulo="Política de privacidade">
      <p>A Umami Estúdio Criativo trata os seus dados de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h2>O que coletamos</h2>
      <p>Nome, e-mail e, se você informar, WhatsApp. Também registramos suas compras e downloads. Os dados de pagamento ficam com o Mercado Pago; não temos acesso ao número do seu cartão.</p>
      <h2>Para que usamos</h2>
      <p>Para liberar e enviar os materiais, dar suporte, identificar os PDFs com o seu nome e e-mail (proteção contra cópias) e, se você não se opuser, avisar sobre novos conteúdos da Umami.</p>
      <h2>Com quem compartilhamos</h2>
      <p>Só com os serviços necessários para o funcionamento: Mercado Pago (pagamentos), Supabase (banco de dados) e o serviço de envio de e-mails. Não vendemos seus dados.</p>
      <h2>Seus direitos</h2>
      <p>Você pode pedir a qualquer momento uma cópia, a correção ou a exclusão dos seus dados, ou deixar de receber nossos e-mails, pelo WhatsApp ou e-mail informados nesta página.</p>
    </TextoLegal>
  );
}
