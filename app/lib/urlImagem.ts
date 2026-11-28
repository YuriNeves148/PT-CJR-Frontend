const BACKEND_PUBLICO = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");

export function urlImagem(url: string | null | undefined, padrao: string) {
  if (url?.startsWith("/uploads/")) return `${BACKEND_PUBLICO}${url}`;
  if (url?.startsWith(`${BACKEND_PUBLICO}/uploads/`)) return url;
  return padrao;
}
