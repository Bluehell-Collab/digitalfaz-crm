"use client";

export function BotaoImprimir() {
  return (
    <button onClick={() => window.print()} className="botao-secundario">
      Baixar PDF
    </button>
  );
}
