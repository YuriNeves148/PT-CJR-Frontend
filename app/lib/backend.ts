import { cookies } from "next/headers";
import type { AvaliacaoLoja } from "@/app/components/loja/LojaAvaliacoes";
import type { ProdutoLoja } from "@/app/components/loja/ProdutoCard";

export const BACKEND_URL = (
  process.env.BACKEND_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

const BACKEND_PUBLIC_URL = (
  process.env.BACKEND_PUBLIC_URL ?? BACKEND_URL
).replace(/\/+$/, "");

export type UsuarioSessao = {
  id: number;
  nome: string;
  username?: string;
  email?: string;
};

type CategoriaApi = { id: number; nome: string } | null;

type ProdutoApi = {
  id: number;
  nome: string;
  preco: string | number;
  estoque: number;
  imagem?: { url_imagem: string; ordem: number }[];
  media_avaliacoes: number | null;
  total_avaliacoes: number;
  createdAt?: string | null;
};

type AvaliacaoLojaApi = {
  id: number;
  nota: number;
  comentario: string | null;
  usuario: { id: number; nome: string; foto_perfil_url: string | null };
};

export type LojaApi = {
  id: number;
  nome: string;
  usuario_id: number;
  logo_url: string | null;
  banner_url: string | null;
  foto_perfil_url: string | null;
  categoria: CategoriaApi;
  usuario: {
    id: number;
    nome: string;
    foto_perfil_url: string | null;
  };
  produtos: ProdutoApi[];
  avaliacoes_loja: AvaliacaoLojaApi[];
  media_avaliacoes: number | null;
  total_avaliacoes: number;
};

export type ProdutoDetalheApi = {
  id: number;
  loja_id: number;
  categoria_id: number;
  nome: string;
  descricao: string | null;
  preco: string | number;
  estoque: number;
  imagem?: { id: number; url_imagem: string; ordem: number }[];
};

export type AvaliacaoApi = {
  id: number;
  nota: number;
  comentario: string | null;
  createdAt: string | null;
  produto_id?: number;
  loja_id?: number;
  usuario: { id: number; nome: string; foto_perfil_url: string | null };
};

export type PerfilPublico = {
  id: number;
  nome: string;
  username: string | null;
  foto_perfil_url: string | null;
  lojas: {
    id: number;
    nome: string;
    foto_perfil_url: string | null;
    logo_url: string | null;
    banner_url: string | null;
    categoria: CategoriaApi;
  }[];
};

export type Consulta<T> =
  | { status: "ok"; dados: T }
  | { status: "nao-encontrado" }
  | { status: "erro" };

export async function getTokenSessao() {
  const cookieStore = await cookies();
  return cookieStore.get("session")?.value ?? null;
}

export async function getUsuarioSessao(): Promise<UsuarioSessao | null> {
  const token = await getTokenSessao();
  if (!token) return null;

  try {
    const resposta = await fetch(`${BACKEND_URL}/user/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!resposta.ok) return null;

    const usuario: unknown = await resposta.json();

    if (
      typeof usuario === "object" &&
      usuario !== null &&
      "id" in usuario &&
      typeof usuario.id === "number"
    ) {
      return usuario as UsuarioSessao;
    }

    return null;
  } catch {
    return null;
  }
}

export function idValido(id: string) {
  return /^[1-9][0-9]{0,9}$/.test(id) && Number(id) <= 2_147_483_647;
}

async function consultarPublico<T>(caminho: string): Promise<Consulta<T>> {
  try {
    const resposta = await fetch(`${BACKEND_URL}${caminho}`, {
      cache: "no-store",
    });

    if (resposta.status === 404 || resposta.status === 400) {
      return { status: "nao-encontrado" };
    }

    if (!resposta.ok) return { status: "erro" };

    return { status: "ok", dados: (await resposta.json()) as T };
  } catch {
    return { status: "erro" };
  }
}

export function buscarLoja(id: string): Promise<Consulta<LojaApi>> {
  if (!idValido(id)) return Promise.resolve({ status: "nao-encontrado" });
  return consultarPublico<LojaApi>(`/lojas/${id}`);
}

export function buscarPerfil(id: string): Promise<Consulta<PerfilPublico>> {
  if (!idValido(id)) return Promise.resolve({ status: "nao-encontrado" });
  return consultarPublico<PerfilPublico>(`/user/${id}`);
}

export function buscarProduto(
  id: string,
): Promise<Consulta<ProdutoDetalheApi>> {
  if (!idValido(id)) return Promise.resolve({ status: "nao-encontrado" });
  return consultarPublico<ProdutoDetalheApi>(`/produtos/${id}`);
}

export function buscarCategoria(id: number) {
  return consultarPublico<{ id: number; nome: string }>(`/categorias/${id}`);
}

export function buscarAvaliacoesProduto(produtoId: number) {
  return consultarPublico<AvaliacaoApi[]>(
    `/avaliacoes-produtos?produto_id=${produtoId}`,
  );
}

type AvaliacaoDoUsuarioApi = AvaliacaoApi & {
  produto?: { id: number; nome: string };
  lojas?: { id: number; nome: string };
};

export type AvaliacaoDoUsuario = {
  chave: string;
  tipo: "Produto" | "Loja";
  alvo: string;
  href: string;
  nota: number;
  comentario: string;
  criadaEm: number;
};

// junta as avaliações de produtos e de lojas escritas pelo usuário, mais recentes primeiro
export async function buscarAvaliacoesDoUsuario(
  usuarioId: number,
): Promise<AvaliacaoDoUsuario[] | null> {
  const [deProdutos, deLojas] = await Promise.all([
    consultarPublico<AvaliacaoDoUsuarioApi[]>(
      `/avaliacoes-produtos?usuario_id=${usuarioId}`,
    ),
    consultarPublico<AvaliacaoDoUsuarioApi[]>(
      `/avaliacoes-loja?usuario_id=${usuarioId}`,
    ),
  ]);
  if (deProdutos.status !== "ok" || deLojas.status !== "ok") return null;

  const data = (valor: string | null) => (valor ? Date.parse(valor) || 0 : 0);

  return [
    ...avaliacoesValidas(deProdutos.dados).map((avaliacao) => ({
      chave: `produto-${avaliacao.id}`,
      tipo: "Produto" as const,
      alvo: avaliacao.produto?.nome ?? "Produto",
      href: `/produtos_logado?id=${avaliacao.produto_id}`,
      nota: avaliacao.nota,
      comentario: avaliacao.comentario ?? "",
      criadaEm: data(avaliacao.createdAt),
    })),
    ...avaliacoesValidas(deLojas.dados).map((avaliacao) => ({
      chave: `loja-${avaliacao.id}`,
      tipo: "Loja" as const,
      alvo: avaliacao.lojas?.nome ?? "Loja",
      href: `/loja/${avaliacao.loja_id}`,
      nota: avaliacao.nota,
      comentario: avaliacao.comentario ?? "",
      criadaEm: data(avaliacao.createdAt),
    })),
  ].sort((a, b) => b.criadaEm - a.criadaEm);
}

// só aceita imagens da pasta /uploads do backend
export function urlImagemSegura(url: string | null | undefined) {
  if (!url) return null;
  if (/["'()\\\s<>?#%]/.test(url)) return null;
  const base = [BACKEND_PUBLIC_URL, BACKEND_URL].find((origem) =>
    url.startsWith(`${origem}/uploads/`),
  );
  const caminho = url.startsWith("/uploads/")
    ? url
    : base
      ? url.slice(base.length)
      : null;
  if (!caminho) return null;
  if (caminho.split("/").some((parte) => parte === "." || parte === ".."))
    return null;
  const absoluta = `${BACKEND_PUBLIC_URL}${caminho}`;
  try {
    const imagem = new URL(absoluta);
    if (!["http:", "https:"].includes(imagem.protocol)) return null;
    return imagem.href;
  } catch {
    return null;
  }
}

export function mapearProduto(produto: ProdutoApi): ProdutoLoja {
  const primeiraImagem = [...(produto.imagem ?? [])].sort(
    (a, b) => a.ordem - b.ordem,
  )[0];

  return {
    id: produto.id,
    nome: produto.nome,
    preco: Number(produto.preco),
    estoque: produto.estoque,
    imagemUrl: urlImagemSegura(primeiraImagem?.url_imagem),
    criadoEm: produto.createdAt ? Date.parse(produto.createdAt) || 0 : 0,
    media: produto.media_avaliacoes,
  };
}

export function produtosMelhorAvaliados(produtos: ProdutoApi[]) {
  return produtos
    .filter((produto) => produto.media_avaliacoes !== null)
    .sort(
      (a, b) =>
        (b.media_avaliacoes ?? 0) - (a.media_avaliacoes ?? 0) ||
        b.total_avaliacoes - a.total_avaliacoes,
    )
    .map(mapearProduto);
}

export function mapearAvaliacao(avaliacao: AvaliacaoLojaApi): AvaliacaoLoja {
  return {
    id: avaliacao.id,
    nome: avaliacao.usuario.nome,
    fotoUrl: urlImagemSegura(avaliacao.usuario.foto_perfil_url),
    nota: avaliacao.nota,
    comentario: avaliacao.comentario ?? "",
  };
}

export function avaliacoesValidas<T extends { nota: number }>(avaliacoes: T[]) {
  return avaliacoes.filter(({ nota }) => nota >= 0 && nota <= 5);
}

export function mediaAvaliacoes(avaliacoes: { nota: number }[]) {
  if (avaliacoes.length === 0) return null;
  return (
    avaliacoes.reduce((soma, { nota }) => soma + nota, 0) / avaliacoes.length
  );
}

export function imagensDoProduto(produto: ProdutoDetalheApi) {
  return [...(produto.imagem ?? [])]
    .sort((a, b) => a.ordem - b.ordem)
    .map((imagem) => urlImagemSegura(imagem.url_imagem))
    .filter((url) => url !== null);
}
