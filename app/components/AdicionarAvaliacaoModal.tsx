"use client";

import AvaliacaoModal from "./AvaliacaoModal";
import { servicosAvaliacao, type TipoAvaliacao } from "@/app/service/avaliacoes";

interface AdicionarAvaliacaoModalProps {
  tipo?: TipoAvaliacao;
  alvoId: number;
  nome: string;
  onFechar: () => void;
  onCriado: () => void;
}

export default function AdicionarAvaliacaoModal({
  tipo = "loja",
  alvoId,
  nome,
  onFechar,
  onCriado,
}: AdicionarAvaliacaoModalProps) {
  return (
    <AvaliacaoModal
      tipo={tipo}
      nome={nome}
      textoBotao="Avaliar"
      onSalvar={async (dados) => {
        await servicosAvaliacao[tipo].criar(alvoId, dados);
        onCriado();
        onFechar();
      }}
      onFechar={onFechar}
    />
  );
}
