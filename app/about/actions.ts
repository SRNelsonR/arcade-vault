"use server";

import { Resend } from "resend";

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | { status: "error" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const name = field(formData, "name");

  // Honeypot: un bot rellenó el campo oculto → éxito falso, sin llamar a Resend.
  if (field(formData, "website") !== "") {
    return { status: "success", name };
  }

  const email = field(formData, "email");
  const msg = field(formData, "msg");

  if (
    name.length < 1 || name.length > 60 ||
    email.length < 1 || email.length > 120 || !EMAIL_RE.test(email) ||
    msg.length < 1 || msg.length > 2000
  ) {
    return { status: "error" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error(
      "[contact] Faltan variables de entorno: RESEND_API_KEY, CONTACT_TO_EMAIL y CONTACT_FROM_EMAIL son obligatorias.",
    );
    return { status: "error" };
  }

  // Sin saltos de línea en el asunto (evita inyección de cabeceras).
  const subjectName = name.replace(/[\r\n]+/g, " ");

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Arcade Vault] Mensaje de ${subjectName}`,
      text: `Nombre: ${name}\nCorreo: ${email}\n\nMensaje:\n${msg}`,
    });
    if (error) {
      console.error("[contact] Resend devolvió un error:", error);
      return { status: "error" };
    }
  } catch (err) {
    console.error("[contact] Falló el envío con Resend:", err);
    return { status: "error" };
  }

  return { status: "success", name };
}
