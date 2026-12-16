import { ORIGENS } from "@/lib/funil";
import { criarLead } from "../../actions";

const CAMPOS = [
  { nome: "nome", rotulo: "Nome do contato", obrigatorio: true },
  { nome: "empresa", rotulo: "Empresa" },
  { nome: "segmento", rotulo: "Segmento" },
  { nome: "cidade", rotulo: "Cidade" },
  { nome: "telefone", rotulo: "WhatsApp / telefone" },
  { nome: "instagram", rotulo: "Instagram" },
  { nome: "site", rotulo: "Site" },
];

export default function NovoLead() {
  return (
    <form action={criarLead} className="cartao mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">Novo lead</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {CAMPOS.map((c) => (
          <label key={c.nome} className="block text-sm">
            {c.rotulo}
            <input name={c.nome} required={c.obrigatorio} className="campo" />
          </label>
        ))}
        <label className="block text-sm">
          Origem
          <select name="origem" className="campo" defaultValue="whatsapp">
            {ORIGENS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm">
        Observações
        <textarea name="observacoes" rows={3} className="campo" />
      </label>
      <button className="botao">Salvar lead</button>
    </form>
  );
}
