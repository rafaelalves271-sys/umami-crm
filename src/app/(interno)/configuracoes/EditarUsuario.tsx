"use client";

import { useState, useTransition } from "react";
import { vincularUsuario } from "../actions";

const PERFIS = { equipe: "Equipe", admin: "Administrador", cliente: "Cliente" };

export function EditarUsuario({
  id,
  perfil,
  clienteId,
  clientes,
}: {
  id: string;
  perfil: string;
  clienteId: string | null;
  clientes: { id: string; nome: string }[];
}) {
  const [p, setP] = useState(perfil);
  const [c, setC] = useState(clienteId ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const mudou = p !== perfil || (p === "cliente" && c !== (clienteId ?? ""));
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <select className="campo w-auto py-1" value={p} onChange={(e) => setP(e.target.value)}>
        {Object.entries(PERFIS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
      </select>
      {p === "cliente" && (
        <select className={`campo w-auto py-1 ${!c ? "border-vermelho" : ""}`} value={c} onChange={(e) => setC(e.target.value)}>
          <option value="">Escolha o restaurante</option>
          {clientes.map((cl) => <option key={cl.id} value={cl.id}>{cl.nome}</option>)}
        </select>
      )}
      {mudou && (
        <button
          type="button"
          className="btn-primario py-1"
          disabled={pendente}
          onClick={() => iniciar(async () => {
            const r = await vincularUsuario(id, p, c || null);
            setMsg(r.erro ?? "Salvo.");
          })}
        >
          Salvar
        </button>
      )}
      {msg && <span className="text-xs text-cinza">{msg}</span>}
    </div>
  );
}
