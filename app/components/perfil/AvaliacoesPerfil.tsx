"use client";

import Link from "next/link";
import { useState } from "react";
import { Estrelas } from "@/app/components/loja/LojaAvaliacoes";
import type { AvaliacaoDoUsuario } from "@/app/lib/backend";

const LIMITE_AVALIACOES = 5;

type AvaliacoesPerfilProps = {
  avaliacoes: AvaliacaoDoUsuario[] | null;
  textoVazio: string;
};

export default function AvaliacoesPerfil({
  avaliacoes,
  textoVazio,
}: AvaliacoesPerfilProps) {
  const [mostrarMais, setMostrarMais] = useState(false);
  const lista = avaliacoes ?? [];
  const visiveis = mostrarMais ? lista : lista.slice(0, LIMITE_AVALIACOES);

  return (
    <section className="mt-16">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-[#171917]">Avaliações</h2>

        {lista.length > LIMITE_AVALIACOES && (
          <button
            type="button"
            onClick={() => setMostrarMais(!mostrarMais)}
            aria-expanded={mostrarMais}
            className="cursor-pointer font-semibold text-[#7137f5] hover:underline"
          >
            {mostrarMais ? "Ver menos" : "Ver mais"}
          </button>
        )}
      </div>

      {avaliacoes === null ? (
        <p role="alert" className="mt-6 text-gray-600">
          Não foi possível carregar as avaliações agora.
        </p>
      ) : lista.length === 0 ? (
        <p className="mt-6 text-gray-600">{textoVazio}</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {visiveis.map((avaliacao) => (
            <li key={avaliacao.chave}>
              <Link
                href={avaliacao.href}
                className="block rounded-2xl bg-white p-5 shadow-sm transition-opacity hover:opacity-80"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-0 text-[#171917]">
                    <span className="text-sm text-gray-500">
                      {avaliacao.tipo}:{" "}
                    </span>
                    <span className="font-semibold break-words">
                      {avaliacao.alvo}
                    </span>
                  </p>
                  <Estrelas
                    nota={avaliacao.nota}
                    tamanho="text-xl"
                    corVazia="text-gray-300"
                  />
                </div>
                {avaliacao.comentario && (
                  <p className="mt-2 whitespace-pre-line break-words text-gray-700">
                    {avaliacao.comentario}
                  </p>
                )}
                {avaliacao.criadaEm > 0 && (
                  <p className="mt-2 text-xs text-gray-500">
                    {new Date(avaliacao.criadaEm).toLocaleDateString("pt-BR")}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
