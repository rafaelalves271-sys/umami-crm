"use client";

import { useRef } from "react";

/** Botão que abre um painel modal nativo (<dialog>). */
export function Dialogo({
  botao,
  titulo,
  children,
  classeBotao = "btn-primario",
}: {
  botao: React.ReactNode;
  titulo: string;
  children: React.ReactNode;
  classeBotao?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fechar = () => ref.current?.close();
  return (
    <>
      <button type="button" className={classeBotao} onClick={() => ref.current?.showModal()}>{botao}</button>
      <dialog ref={ref} className="m-auto w-full max-w-lg rounded-2xl border border-linha bg-marfim p-0 backdrop:bg-preto/40">
        <div className="flex items-center justify-between border-b border-linha px-5 py-3">
          <h2 className="font-extrabold">{titulo}</h2>
          <button type="button" onClick={fechar} className="text-2xl leading-none text-cinza" aria-label="Fechar">×</button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </dialog>
    </>
  );
}
