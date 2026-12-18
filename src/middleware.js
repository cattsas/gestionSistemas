import { NextResponse } from "next/server";
import { COOKIE, verifySession } from "@/lib/auth/session";
import { usuarioVigente } from "@/lib/auth/vigencia";

/** Endpoints que tienen que responder sin sesion. */
const API_PUBLICA = new Set(["/api/login", "/api/logout"]);

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const esApi = pathname.startsWith("/api");

  if (esApi && API_PUBLICA.has(pathname)) return NextResponse.next();

  let session = await verifySession(request.cookies.get(COOKIE)?.value);

  // Firma valida pero el usuario ya no existe (lo borraron): es como no tener
  // sesion, y hay que sacarle la cookie porque, si no, "/" lo mandaria de
  // vuelta a /dashboard y entraria en un ciclo de redirecciones.
  let sesionCaida = false;
  if (session && !(await usuarioVigente(session))) {
    session = null;
    sesionCaida = true;
  }
  const limpiar = (respuesta) => {
    if (sesionCaida) respuesta.cookies.set(COOKIE, "", { path: "/", maxAge: 0 });
    return respuesta;
  };

  if (!session) {
    // Un endpoint de API nunca se redirige a HTML: eso convierte un 401
    // legible en un "SyntaxError: Unexpected token '<'" del lado del cliente.
    if (esApi) {
      return limpiar(
        NextResponse.json(
          { error: { code: "UNAUTHENTICATED", message: "Sesión requerida" } },
          { status: 401 }
        )
      );
    }

    if (pathname === "/") return limpiar(NextResponse.next());

    const login = new URL("/", request.url);
    login.searchParams.set("next", pathname);
    return limpiar(NextResponse.redirect(login, 307));
  }

  // Con sesion activa, la pantalla de login no tiene sentido.
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/dashboard", request.url), 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/api/:path*"],
  // Node y no Edge: para comprobar en la base que el usuario sigue existiendo
  // (ver auth/vigencia). Estable desde Next 15.5.
  runtime: "nodejs",
};
