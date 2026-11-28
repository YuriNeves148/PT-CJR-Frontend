import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

// Repassa a requisição ao Nest com o token do cookie "session".
export async function repassarParaBackend(
  request: NextRequest,
  caminho: string,
  metodo: "POST" | "PATCH" | "DELETE"
) {
  const token = request.cookies.get("session")?.value;

  if (!token) {
    return NextResponse.json(
      { mensagem: "Usuário não autenticado." },
      { status: 401 }
    );
  }

  try {
    const corpo = metodo === "DELETE" ? undefined : await request.arrayBuffer();
    // no upload o Content-Type leva o boundary que separa os campos
    const tipoConteudo = request.headers.get("content-type");

    const resposta = await fetch(`${BACKEND_URL}${caminho}`, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(corpo?.byteLength && tipoConteudo ? { "Content-Type": tipoConteudo } : {}),
      },
      body: corpo?.byteLength ? corpo : undefined,
      cache: "no-store",
    });

    const texto = await resposta.text();
    let dados: unknown = null;
    try {
      dados = texto ? JSON.parse(texto) : null;
    } catch {
      dados = { mensagem: texto };
    }

    return NextResponse.json(dados, { status: resposta.status });
  } catch {
    return NextResponse.json(
      { mensagem: "Não foi possível conectar ao servidor." },
      { status: 502 }
    );
  }
}
