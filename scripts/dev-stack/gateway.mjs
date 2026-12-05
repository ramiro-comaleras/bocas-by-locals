// =====================================================================
// SOLO PARA PRUEBAS LOCALES SIN DOCKER.
// Imita la API de Supabase en http://127.0.0.1:54321:
//   /rest/v1/*     → PostgREST
//   /auth/v1/*     → GoTrue
//   /storage/v1/*  → almacenamiento mínimo en disco (subidas firmadas y lectura pública)
// Además levanta un servidor SMTP "sumidero" que guarda los emails de GoTrue
// (magic links) en .dev-stack/mail/.
// Con Supabase real (nube o `npx supabase start`) este archivo NO se usa.
// =====================================================================
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { Readable } from "node:stream";

const PORT = Number(process.env.GATEWAY_PORT ?? 54321);
const REST = process.env.REST_URL ?? "http://127.0.0.1:54330";
const AUTH = process.env.AUTH_URL ?? "http://127.0.0.1:54329";
const SMTP_PORT = Number(process.env.SMTP_PORT ?? 54325);
const STACK_DIR = process.env.STACK_DIR ?? path.resolve(".dev-stack");
const STORAGE_DIR = path.join(STACK_DIR, "storage");
const MAIL_DIR = path.join(STACK_DIR, "mail");
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error("JWT_SECRET requerido");

fs.mkdirSync(STORAGE_DIR, { recursive: true });
fs.mkdirSync(MAIL_DIR, { recursive: true });

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
  "access-control-allow-headers":
    "authorization,apikey,content-type,x-client-info,x-upsert,cache-control,prefer,range,accept-profile,content-profile,x-supabase-api-version",
  "access-control-expose-headers": "content-range,x-total-count",
};

// ---------------- JWT (HS256) ----------------
const b64url = (buf) => Buffer.from(buf).toString("base64url");
function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${sig}`;
}
function verifyJwt(token) {
  if (!token) return null;
  const [h, b, s] = token.split(".");
  if (!h || !b || !s) return null;
  const expected = crypto.createHmac("sha256", JWT_SECRET).update(`${h}.${b}`).digest("base64url");
  if (expected.length !== s.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(s))) return null;
  const payload = JSON.parse(Buffer.from(b, "base64url").toString());
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  return payload;
}
function bearer(req) {
  const value = req.headers.authorization ?? "";
  return value.startsWith("Bearer ") ? value.slice(7) : null;
}

// ---------------- Proxy ----------------
function proxy(req, res, target, prefix) {
  const incoming = new URL(req.url, "http://local");
  const upstreamPath = incoming.pathname.slice(prefix.length) || "/";
  const targetUrl = new URL(upstreamPath + incoming.search, target);
  const headers = { ...req.headers, host: targetUrl.host };
  const upstream = http.request(targetUrl, { method: req.method, headers }, (up) => {
    res.writeHead(up.statusCode ?? 502, { ...up.headers, ...CORS });
    up.pipe(res);
  });
  upstream.on("error", (error) => {
    res.writeHead(502, { "content-type": "application/json", ...CORS });
    res.end(JSON.stringify({ message: `gateway: ${error.message}` }));
  });
  req.pipe(upstream);
}

// ---------------- Storage mínimo ----------------
const MIME = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".avif": "image/avif", ".gif": "image/gif", ".svg": "image/svg+xml", ".mp4": "video/mp4",
  ".webm": "video/webm", ".mov": "video/quicktime",
};
function safeObjectPath(bucket, objectPath) {
  const full = path.resolve(STORAGE_DIR, bucket, objectPath);
  if (!full.startsWith(path.resolve(STORAGE_DIR, bucket) + path.sep)) throw new Error("ruta inválida");
  return full;
}
function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", ...CORS });
  res.end(JSON.stringify(body));
}
async function readUpload(req) {
  const contentType = req.headers["content-type"] ?? "application/octet-stream";
  const request = new Request("http://local/upload", {
    method: "POST",
    headers: { "content-type": contentType },
    body: Readable.toWeb(req),
    duplex: "half",
  });
  if (contentType.startsWith("multipart/form-data")) {
    const form = await request.formData();
    for (const [, value] of form.entries()) {
      if (typeof value !== "string") {
        return { data: Buffer.from(await value.arrayBuffer()), type: value.type || "application/octet-stream" };
      }
    }
    throw new Error("no hay archivo en el formulario");
  }
  return { data: Buffer.from(await request.arrayBuffer()), type: contentType };
}
function writeObject(bucket, objectPath, upload) {
  const file = safeObjectPath(bucket, objectPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, upload.data);
  fs.writeFileSync(`${file}.meta.json`, JSON.stringify({ contentType: upload.type }));
}

async function storage(req, res) {
  const url = new URL(req.url, "http://local");
  const rest = url.pathname.replace(/^\/storage\/v1/, "");
  try {
    // Lectura pública
    let m = rest.match(/^\/object\/public\/([^/]+)\/(.+)$/);
    if (m && (req.method === "GET" || req.method === "HEAD")) {
      const file = safeObjectPath(m[1], decodeURIComponent(m[2]));
      if (!fs.existsSync(file)) return json(res, 404, { message: "Object not found" });
      let type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
      if (fs.existsSync(`${file}.meta.json`)) type = JSON.parse(fs.readFileSync(`${file}.meta.json`, "utf8")).contentType;
      res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=3600", ...CORS });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(file).pipe(res);
    }
    // Crear URL de subida firmada (requiere service role)
    m = rest.match(/^\/object\/upload\/sign\/([^/]+)\/(.+)$/);
    if (m && req.method === "POST") {
      const claims = verifyJwt(bearer(req));
      if (claims?.role !== "service_role") return json(res, 403, { message: "Unauthorized" });
      const objectPath = decodeURIComponent(m[2]);
      const token = signJwt({ bucket: m[1], path: objectPath, exp: Math.floor(Date.now() / 1000) + 7200 });
      return json(res, 200, { url: `/object/upload/sign/${m[1]}/${encodeURI(objectPath)}?token=${token}`, token });
    }
    // Subir con URL firmada
    if (m && req.method === "PUT") {
      const claims = verifyJwt(url.searchParams.get("token"));
      const objectPath = decodeURIComponent(m[2]);
      if (!claims || claims.bucket !== m[1] || claims.path !== objectPath) return json(res, 403, { message: "Invalid signature" });
      writeObject(m[1], objectPath, await readUpload(req));
      return json(res, 200, { Key: `${m[1]}/${objectPath}` });
    }
    // Subida directa con service role
    m = rest.match(/^\/object\/([^/]+)\/(.+)$/);
    if (m && (req.method === "POST" || req.method === "PUT")) {
      const claims = verifyJwt(bearer(req));
      if (claims?.role !== "service_role") return json(res, 403, { message: "Unauthorized" });
      const objectPath = decodeURIComponent(m[2]);
      writeObject(m[1], objectPath, await readUpload(req));
      return json(res, 200, { Key: `${m[1]}/${objectPath}` });
    }
    // Borrar
    m = rest.match(/^\/object\/([^/]+)$/);
    if (m && req.method === "DELETE") {
      const claims = verifyJwt(bearer(req));
      if (claims?.role !== "service_role") return json(res, 403, { message: "Unauthorized" });
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const { prefixes = [] } = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const removed = [];
      for (const prefix of prefixes) {
        const file = safeObjectPath(m[1], prefix);
        if (fs.existsSync(file)) {
          fs.rmSync(file);
          fs.rmSync(`${file}.meta.json`, { force: true });
          removed.push({ name: prefix });
        }
      }
      return json(res, 200, removed);
    }
    return json(res, 404, { message: `storage local: ruta no soportada ${req.method} ${rest}` });
  } catch (error) {
    return json(res, 400, { message: error instanceof Error ? error.message : String(error) });
  }
}

http
  .createServer((req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, CORS);
      return res.end();
    }
    const pathname = new URL(req.url, "http://local").pathname;
    if (pathname.startsWith("/rest/v1")) return proxy(req, res, REST, "/rest/v1");
    if (pathname.startsWith("/auth/v1")) return proxy(req, res, AUTH, "/auth/v1");
    if (pathname.startsWith("/storage/v1")) return void storage(req, res);
    json(res, 404, { message: "not found" });
  })
  .listen(PORT, "127.0.0.1", () => console.log(`gateway en http://127.0.0.1:${PORT}`));

// ---------------- SMTP sumidero ----------------
net
  .createServer((socket) => {
    let inData = false;
    let buffer = "";
    let message = "";
    const reply = (line) => socket.write(`${line}\r\n`);
    reply("220 localhost ESMTP dev-stack");
    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      let index;
      while ((index = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (inData) {
          if (line === ".") {
            inData = false;
            const file = path.join(MAIL_DIR, `${Date.now()}-${crypto.randomUUID()}.eml`);
            fs.writeFileSync(file, message);
            message = "";
            reply("250 OK");
          } else {
            message += `${line.startsWith("..") ? line.slice(1) : line}\n`;
          }
          continue;
        }
        const command = line.slice(0, 4).toUpperCase();
        if (command === "EHLO" || command === "HELO") reply("250 localhost");
        else if (command === "MAIL" || command === "RCPT" || command === "RSET" || command === "NOOP") reply("250 OK");
        else if (command === "DATA") {
          inData = true;
          reply("354 End data with <CR><LF>.<CR><LF>");
        } else if (command === "QUIT") {
          reply("221 Bye");
          socket.end();
        } else reply("250 OK");
      }
    });
    socket.on("error", () => {});
  })
  .listen(SMTP_PORT, "127.0.0.1", () => console.log(`smtp en 127.0.0.1:${SMTP_PORT}`));
