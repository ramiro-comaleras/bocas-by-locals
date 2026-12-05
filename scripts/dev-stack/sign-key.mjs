// Genera una clave JWT (anon o service_role) para el entorno local sin Docker.
import crypto from "node:crypto";

const secret = process.env.JWT_SECRET;
const role = process.env.ROLE ?? "anon";
if (!secret) throw new Error("JWT_SECRET requerido");

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const header = b64({ alg: "HS256", typ: "JWT" });
const payload = b64({ iss: "supabase-local", role, iat: 1700000000, exp: 2000000000 });
const signature = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
process.stdout.write(`${header}.${payload}.${signature}`);
