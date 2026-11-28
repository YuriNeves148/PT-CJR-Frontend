import { redirect } from "next/navigation";
import FeedConteudo from "@/app/components/feed/FeedConteudo";
import { getUsuarioSessao } from "@/app/lib/backend";

export default async function FeedLogado() {
  if (!(await getUsuarioSessao())) redirect("/feed_deslogado");
  return <FeedConteudo />;
}
