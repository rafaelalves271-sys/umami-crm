import type { Metadata } from "next";
import { TextoLegal } from "../TextoLegal";

export const metadata: Metadata = { title: "Termos de uso e reembolso" };

export default function Reembolso() {
  return (
    <TextoLegal titulo="Termos de uso e reembolso">
      <p>Estes termos valem para os e-books e materiais digitais vendidos pela Umami Estúdio Criativo nesta página. Cursos vendidos pela Hotmart seguem também os termos da Hotmart.</p>
      <h2>Acesso</h2>
      <p>Depois da confirmação do pagamento, você recebe por e-mail um link pessoal para a sua área do aluno, onde pode baixar os PDFs comprados. O link é individual e não deve ser compartilhado.</p>
      <h2>Uso do material</h2>
      <p>A compra dá direito ao uso pessoal do material. Não é permitido revender, distribuir, publicar ou compartilhar os arquivos, no todo ou em parte. Cada PDF sai identificado com o nome e o e-mail de quem comprou.</p>
      <h2>Reembolso</h2>
      <p>Conforme o Código de Defesa do Consumidor (art. 49), você pode desistir da compra em até 7 dias corridos a partir da data do pagamento, sem precisar explicar o motivo. Basta pedir pelo WhatsApp ou e-mail informados nesta página. O valor é devolvido pela mesma forma de pagamento, e o acesso ao material é encerrado.</p>
      <h2>Pagamento</h2>
      <p>Os pagamentos são processados pelo Mercado Pago, por Pix ou cartão de crédito. A Umami não recebe nem guarda os dados do seu cartão.</p>
    </TextoLegal>
  );
}
