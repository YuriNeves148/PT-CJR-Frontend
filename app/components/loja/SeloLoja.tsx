export const LOGO_LOJA_PADRAO = "/img_feed/loja-sem-imagem.png";

type SeloLojaProps = {
  nome: string;
  logoUrl: string | null | undefined;
  tamanho?: string;
  posicao?: string;
};

export default function SeloLoja({
  nome,
  logoUrl,
  tamanho = "h-9 w-9",
  posicao = "right-0 top-0",
}: SeloLojaProps) {
  return (
    <span
      title={nome}
      className={`pointer-events-none absolute ${posicao} ${tamanho} overflow-hidden rounded-full border border-white bg-white shadow`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoUrl || LOGO_LOJA_PADRAO}
        alt={`Loja ${nome}`}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
