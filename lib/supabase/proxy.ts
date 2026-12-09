import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
/**
 * Refresca la sesión de Supabase en cada petición. No protege ni redirige
 * ninguna ruta.
 */
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Evitan que un CDN cachee una respuesta con cookies de sesión.
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );
  // No poner código entre la creación del cliente y getClaims(): es la
  // llamada que refresca el token.
  await supabase.auth.getClaims();
  return response;
}
