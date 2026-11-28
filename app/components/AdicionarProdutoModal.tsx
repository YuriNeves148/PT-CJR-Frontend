"use client";

import { useRef } from "react";
import ProdutoModal from "./ProdutoModal";
import { atualizarProduto, criarProduto, salvarFotosProduto } from "@/app/service/produtoService";

interface AdicionarProdutoModalProps {
  lojaId: number;
  onFechar: () => void;
  onCriado: () => void;
  categoriaLojaId?: number | null;
}

export default function AdicionarProdutoModal({ lojaId, onFechar, onCriado, categoriaLojaId }: AdicionarProdutoModalProps) {
  // se só as fotos falharem, não cria o produto de novo na próxima tentativa
  const produtoCriadoId = useRef<number | null>(null);
  const fotosEnviadas = useRef(new Set<number>());

  const fechar = () => {
    if (produtoCriadoId.current !== null) onCriado();
    onFechar();
  };

  return (
    <ProdutoModal
      titulo="Adicionar Produto"
      textoBotao="Adicionar"
      onSalvar={async (dados, fotos) => {
        if (produtoCriadoId.current === null) {
          const produto = await criarProduto(lojaId, dados);
          produtoCriadoId.current = produto.id;
        } else {
          await atualizarProduto(produtoCriadoId.current, dados);
        }

        try {
          await salvarFotosProduto(produtoCriadoId.current, fotos, fotosEnviadas.current);
        } catch (erro) {
          const motivo = erro instanceof Error ? erro.message : "";
          throw new Error(`O produto foi criado, mas uma foto não foi enviada. ${motivo} Tente salvar de novo.`);
        }

        fechar();
      }}
      onFechar={fechar}
      categoriaLojaId={categoriaLojaId}
    />
  );
}
