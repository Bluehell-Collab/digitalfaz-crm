"use client";

import { useFormStatus } from "react-dom";

export function BotaoEnviar({
  children,
  pendente,
  className = "botao",
}: {
  children: React.ReactNode;
  pendente: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending ? pendente : children}
    </button>
  );
}
