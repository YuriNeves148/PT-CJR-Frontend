import { api } from './api';

interface ProdutoApi {
  id: number;
  loja_id: number;
  categoria_id: number;
  nome: string;
  descricao: string | null;
  preco: string;
  estoque: number;
  imagem?: { id: number; url_imagem: string; ordem: number }[];
}

export function urlImagem(caminho: string) {
  if (/^(https?:|blob:|data:)/.test(caminho)) return caminho;
  return `${api.defaults.baseURL}${caminho}`;
}

export interface Categoria {
  id: number;
  nome: string;
  categoria_pai_id: number | null;
}

export interface Produto {
  id: number;
  categoriaId: number;
  lojaId: number;
  nome: string;
  preco: number;
  imagem: string;
  disponivel: boolean;
}

interface LojaApi {
  id: number;
  nome: string;
  logo_url: string | null;
  sticker_url: string | null;
}

export interface Loja {
  id: number;
  nome: string;
  logoUrl: string | null;
}

export async function getLojas(): Promise<Loja[]> {
  const response = await api.get<LojaApi[]>('/lojas');
  return response.data.map((l) => ({
    id: l.id,
    nome: l.nome,
    logoUrl: l.logo_url ? urlImagem(l.logo_url) : l.sticker_url ? urlImagem(l.sticker_url) : null,
  }));
}

// "Acessórios" -> "acessorios", usado na URL /categoria/[slug]
export function slugify(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

export async function getCategorias(): Promise<Categoria[]> {
  const response = await api.get<Categoria[]>('/categorias');
  return response.data;
}

export async function getProdutos(): Promise<Produto[]> {
  const response = await api.get<ProdutoApi[]>('/produtos');
  return response.data.map((p) => {
    const primeiraImagem = [...(p.imagem ?? [])].sort((a, b) => a.ordem - b.ordem)[0];
    return {
      id: p.id,
      categoriaId: p.categoria_id,
      lojaId: p.loja_id,
      nome: p.nome,
      preco: Number(p.preco),
      imagem: primeiraImagem ? urlImagem(primeiraImagem.url_imagem) : '/logo-stockio.png',
      disponivel: p.estoque > 0,
    };
  });
}

export interface ProdutoFormData {
  categoria_id: number;
  nome: string;
  descricao?: string | null;
  preco: number;
  estoque: number;
}

export interface ProdutoDetalhe {
  id: number;
  loja_id: number;
  categoria_id: number;
  nome: string;
  descricao: string | null;
  preco: number;
  estoque: number;
  imagens: { id: number; url: string }[];
}

export async function getProdutoPorId(id: number): Promise<ProdutoDetalhe> {
  const response = await api.get<ProdutoApi>(`/produtos/${id}`);
  const p = response.data;
  return {
    id: p.id,
    loja_id: p.loja_id,
    categoria_id: p.categoria_id,
    nome: p.nome,
    descricao: p.descricao,
    preco: Number(p.preco),
    estoque: p.estoque,
    imagens: [...(p.imagem ?? [])]
      .sort((a, b) => a.ordem - b.ordem)
      .map((img) => ({ id: img.id, url: urlImagem(img.url_imagem) })),
  };
}

async function chamarRotaInterna<T>(url: string, method: string, body?: unknown): Promise<T> {
  const ehArquivo = body instanceof FormData;
  const resposta = await fetch(url, {
    method,
    headers: body && !ehArquivo ? { 'Content-Type': 'application/json' } : undefined,
    body: ehArquivo ? body : body ? JSON.stringify(body) : undefined,
  });
  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    if (resposta.status === 401) {
      throw new Error('Sua sessão expirou ou você não está logado. Faça login novamente.');
    }
    const msg = dados?.message ?? dados?.mensagem ?? 'Não foi possível salvar o produto.';
    throw new Error(Array.isArray(msg) ? msg.join(' ') : msg);
  }
  return dados as T;
}

export function criarProduto(lojaId: number, data: ProdutoFormData) {
  return chamarRotaInterna<ProdutoApi>('/api/produtos/criar', 'POST', { loja_id: lojaId, ...data });
}

export function atualizarProduto(id: number, data: Partial<ProdutoFormData>) {
  return chamarRotaInterna<ProdutoApi>(`/api/produtos/${id}`, 'PATCH', data);
}

export function deletarProduto(id: number) {
  return chamarRotaInterna<ProdutoApi>(`/api/produtos/${id}`, 'DELETE');
}

export type FotoParaSalvar = { arquivo: File | null; imagemId?: number } | null;

function formularioComFoto(arquivo: File) {
  const form = new FormData();
  form.append('imagem', arquivo);
  return form;
}

export function enviarImagemProduto(produtoId: number, arquivo: File) {
  return chamarRotaInterna(`/api/produtos/${produtoId}/imagem`, 'POST', formularioComFoto(arquivo));
}

export function substituirImagemProduto(produtoId: number, imagemId: number, arquivo: File) {
  return chamarRotaInterna(`/api/produtos/${produtoId}/imagens/${imagemId}`, 'PATCH', formularioComFoto(arquivo));
}

export function removerImagemProduto(produtoId: number, imagemId: number) {
  return chamarRotaInterna(`/api/produtos/${produtoId}/imagens/${imagemId}`, 'DELETE');
}

// uma foto por vez, na ordem dos espaços, pulando as que já foram
export async function salvarFotosProduto(produtoId: number, fotos: FotoParaSalvar[], jaEnviadas: Set<number>) {
  for (const [indice, foto] of fotos.entries()) {
    if (!foto?.arquivo || jaEnviadas.has(indice)) continue;

    if (foto.imagemId) {
      await substituirImagemProduto(produtoId, foto.imagemId, foto.arquivo);
    } else {
      await enviarImagemProduto(produtoId, foto.arquivo);
    }
    jaEnviadas.add(indice);
  }
}
