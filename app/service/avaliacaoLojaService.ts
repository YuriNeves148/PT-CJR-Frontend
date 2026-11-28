import { api } from './api';

export interface AvaliacaoLojaDetalhe {
  id: number;
  loja_id: number;
  usuario_id: number;
  nota: number;
  comentario: string | null;
  usuario: { id: number; nome: string; username: string | null; foto_perfil_url: string | null };
}

export interface AvaliacaoFormData {
  nota: number;
  comentario: string | null;
}

export async function getAvaliacaoLoja(id: number): Promise<AvaliacaoLojaDetalhe> {
  const response = await api.get<AvaliacaoLojaDetalhe>(`/avaliacoes-loja/${id}`);
  return response.data;
}

export async function getAvaliacoesDaLoja(lojaId: number): Promise<AvaliacaoLojaDetalhe[]> {
  const response = await api.get<AvaliacaoLojaDetalhe[]>('/avaliacoes-loja', {
    params: { loja_id: lojaId },
  });
  return response.data;
}

export async function getNomeLoja(lojaId: number): Promise<string> {
  const response = await api.get<{ nome: string }>(`/lojas/${lojaId}`);
  return response.data.nome;
}

export async function chamarRotaInterna<T>(url: string, method: string, body?: unknown): Promise<T> {
  const resposta = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    if (resposta.status === 401) {
      throw new Error('Sua sessão expirou ou você não está logado. Faça login novamente.');
    }
    const msg = dados?.message ?? dados?.mensagem ?? 'Não foi possível salvar a avaliação.';
    throw new Error(Array.isArray(msg) ? msg.join(' ') : msg);
  }
  return dados as T;
}

export function criarAvaliacaoLoja(lojaId: number, data: AvaliacaoFormData) {
  return chamarRotaInterna<AvaliacaoLojaDetalhe>('/api/avaliacoes-loja', 'POST', {
    loja_id: lojaId,
    ...data,
  });
}

export function atualizarAvaliacaoLoja(id: number, data: AvaliacaoFormData) {
  return chamarRotaInterna<AvaliacaoLojaDetalhe>(`/api/avaliacoes-loja/${id}`, 'PATCH', data);
}

export function deletarAvaliacaoLoja(id: number) {
  return chamarRotaInterna<AvaliacaoLojaDetalhe>(`/api/avaliacoes-loja/${id}`, 'DELETE');
}
