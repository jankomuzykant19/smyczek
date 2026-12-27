import { POST } from "./app/api/ocena/route.serwer";

/** Cloudflare: pliki z out/ idą same, tu trafia tylko to, czego wśród nich nie ma. */
const worker = {
  fetch: (req: Request) => req.method === "POST" && new URL(req.url).pathname === "/api/ocena" ? POST(req) : new Response("Nie ma takiej strony.", { status: 404 }),
};
export default worker;
