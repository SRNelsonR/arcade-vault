// Verifica la conexión con Supabase. Uso: npm run supabase:check
// Nunca imprime la clave.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
async function check() {
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !key && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);
  if (missing.length > 0) {
    return `variable ausente: ${missing.join(", ")}`;
  }
  let response;
  try {
    response = await fetch(new URL("/auth/v1/settings", url), {
      headers: { apikey: key },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    // El mensaje de fetch puede incluir el valor de la cabecera; solo se
    // imprime el código o el nombre del error.
    return `error de red: ${error.cause?.code ?? error.name}`;
  }
  if (!response.ok) {
    return `estado HTTP ${response.status} ${response.statusText}`;
  }
  return null;
}
const failure = await check();
if (failure) {
  console.error(`Supabase: ERROR — ${failure}`);
  process.exitCode = 1;
} else {
  console.log("Supabase: OK");
}
