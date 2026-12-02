import whatsappHandler from "./api/whatsapp.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Webhook de WhatsApp: GET para verificar y POST para recibir mensajes.
    if (url.pathname === "/api/whatsapp") {
      let body;

      if (request.method === "POST") {
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
      }

      // Adaptador entre el handler actual de Vercel y el formato de Cloudflare Workers.
      const req = {
        method: request.method,
        query: Object.fromEntries(url.searchParams.entries()),
        body
      };

      let statusCode = 200;
      const res = {
        status(code) {
          statusCode = code;
          return this;
        },
        send(value) {
          return new Response(value == null ? "" : String(value), {
            status: statusCode,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store"
            }
          });
        }
      };

      try {
        const response = await whatsappHandler(req, res);
        return response instanceof Response
          ? response
          : new Response("EVENT_RECEIVED", { status: 200 });
      } catch (error) {
        console.error("Error en webhook de WhatsApp:", error?.message || error);
        return new Response("ERROR", { status: 500 });
      }
    }

    // No exponer otras rutas /api/* como archivos estáticos.
    if (url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }

    // El resto de la web se sirve como contenido estático.
    return env.ASSETS.fetch(request);
  }
};
