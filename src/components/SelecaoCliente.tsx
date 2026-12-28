export type OpcaoCliente = { id: string; nome: string; avulso: boolean };

/** Campo Cliente (opcional), com mensais e avulsos em grupos separados. */
export function SelecaoCliente({ id, clientes, atual }: { id: string; clientes: OpcaoCliente[]; atual?: OpcaoCliente | null }) {
  // Mantém na lista o cliente já escolhido mesmo que ele não esteja mais entre as opções
  const opcoes = atual && !clientes.some((c) => c.id === atual.id) ? [atual, ...clientes] : clientes;
  return (
    <div>
      <label className="rotulo" htmlFor={id}>Cliente (opcional)</label>
      <select className="campo" id={id} name="cliente_id" defaultValue={atual?.id ?? ""}>
        <option value="">Nenhum</option>
        {[
          { titulo: "Clientes mensais", itens: opcoes.filter((c) => !c.avulso) },
          { titulo: "Clientes avulsos", itens: opcoes.filter((c) => c.avulso) },
        ].map((g) => g.itens.length > 0 && (
          <optgroup key={g.titulo} label={g.titulo}>
            {g.itens.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
