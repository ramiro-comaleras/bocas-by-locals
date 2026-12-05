// =====================================================================
// SOLO PARA PRUEBAS LOCALES SIN DOCKER.
//
// Emulador mínimo de la API de Supabase sobre un Postgres local, escrito en
// Node sin binarios externos. Escucha en http://127.0.0.1:54321 y cubre lo que
// usa esta app:
//   /rest/v1/*     subconjunto de PostgREST (select/filtros/orden/rango, insert,
//                  upsert, update, delete, rpc) ejecutado con el rol del JWT
//                  (anon / authenticated / service_role), así RLS se aplica de verdad.
//   /auth/v1/*     subconjunto de GoTrue: magic link (OTP + PKCE), verify,
//                  token (pkce / refresh_token), user, logout, admin/generate_link.
//                  Los "emails" con el link quedan en .dev-stack/mail/.
//   /storage/v1/*  subidas firmadas y lectura pública desde disco.
//
// Con Supabase real (nube o `npx supabase start`) este archivo NO se usa.
// =====================================================================
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import postgres from "postgres";

const PORT = Number(process.env.EMULATOR_PORT ?? 54321);
const DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const JWT_SECRET = process.env.JWT_SECRET ?? "super-secret-jwt-token-with-at-least-32-characters-long";
const STACK_DIR = process.env.STACK_DIR ?? path.resolve(".dev-stack");
const PUBLIC_URL = `http://127.0.0.1:${PORT}`;
const STORAGE_DIR = path.join(STACK_DIR, "storage");
const MAIL_DIR = path.join(STACK_DIR, "mail");
const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

fs.mkdirSync(STORAGE_DIR, { recursive: true });
fs.mkdirSync(MAIL_DIR, { recursive: true });

const sql = postgres(DATABASE_URL, { max: 10, onnotice: () => {}, idle_timeout: 20 });

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS,HEAD",
  "access-control-allow-headers":
    "authorization,apikey,content-type,x-client-info,x-upsert,cache-control,prefer,range,accept-profile,content-profile,x-supabase-api-version,x-application-name",
  "access-control-expose-headers": "content-range,x-total-count",
};

// ---------------------------------------------------------------- utilidades
function send(res, status, body, headers = {}) {
  if (body === undefined || body === null || status === 204) {
    res.writeHead(status, { ...CORS, ...headers });
    return res.end();
  }
  const text = typeof body === "string" ? body : JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...CORS, ...headers });
  res.end(text);
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function readJson(req) {
  const raw = (await readBody(req)).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

const b64url = (value) => Buffer.from(value).toString("base64url");

function signJwt(payload) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token) {
  if (!token) return null;
  const [header, body, signature] = token.split(".");
  if (!header || !body || !signature) return null;
  const expected = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  if (expected.length !== signature.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  return payload;
}

function bearer(req) {
  const value = req.headers.authorization ?? "";
  return value.startsWith("Bearer ") ? value.slice(7) : null;
}

const ident = (name) => `"${String(name).replace(/"/g, '""')}"`;

// ---------------------------------------------------------------- metadatos
let meta = null;
async function loadMeta(force = false) {
  if (meta && !force) return meta;
  const columns = await sql`
    select c.relname as table_name, a.attname as column_name, format_type(a.atttypid, a.atttypmod) as type
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'v') and a.attnum > 0 and not a.attisdropped`;
  const fks = await sql`
    select cl.relname as from_table, cf.relname as to_table, a.attname as from_col, af.attname as to_col
    from pg_constraint c
    join pg_class cl on cl.oid = c.conrelid
    join pg_class cf on cf.oid = c.confrelid
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_attribute af on af.attrelid = c.confrelid and af.attnum = c.confkey[1]
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace`;
  const functions = await sql`
    select p.proname as name, p.proretset as retset, t.typtype as rettyptype,
           format_type(p.prorettype, null) as rettype, coalesce(p.proargnames, '{}') as argnames,
           array(select format_type(x, null) from unnest(p.proargtypes) x) as argtypes
    from pg_proc p join pg_type t on t.oid = p.prorettype
    where p.pronamespace = 'public'::regnamespace`;
  const tables = new Map();
  for (const row of columns) {
    if (!tables.has(row.table_name)) tables.set(row.table_name, new Map());
    tables.get(row.table_name).set(row.column_name, row.type);
  }
  meta = { tables, fks, functions: new Map(functions.map((f) => [f.name, f])) };
  return meta;
}

function columnType(table, column) {
  const type = meta.tables.get(table)?.get(column);
  if (!type) throw restError(400, "PGRST204", `Could not find the '${column}' column of '${table}'`);
  return type;
}

function restError(status, code, message, details = null, hint = null) {
  const error = new Error(message);
  error.rest = { status, body: { code, message, details, hint } };
  return error;
}

// ---------------------------------------------------------------- PostgREST
function splitTopLevel(input, separator = ",") {
  const parts = [];
  let depth = 0;
  let quoted = false;
  let current = "";
  for (const char of input) {
    if (char === '"') quoted = !quoted;
    if (!quoted && char === "(") depth++;
    if (!quoted && char === ")") depth--;
    if (!quoted && depth === 0 && char === separator) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  if (current !== "") parts.push(current);
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

function unquote(value) {
  return value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
}

/** Traduce "op.valor" (o "not.op.valor") a SQL sobre la columna. */
function buildCondition(table, column, expression, params, alias = "t") {
  let negate = false;
  let expr = expression;
  if (expr.startsWith("not.")) {
    negate = true;
    expr = expr.slice(4);
  }
  const dot = expr.indexOf(".");
  const op = dot === -1 ? expr : expr.slice(0, dot);
  const raw = dot === -1 ? "" : expr.slice(dot + 1);
  const type = columnType(table, column);
  const col = `${alias}.${ident(column)}`;
  const param = (value) => {
    params.push(value);
    return `$${params.length}`;
  };
  let clause;
  switch (op) {
    case "eq": clause = `${col} = ${param(unquote(raw))}::${type}`; break;
    case "neq": clause = `${col} <> ${param(unquote(raw))}::${type}`; break;
    case "gt": clause = `${col} > ${param(unquote(raw))}::${type}`; break;
    case "gte": clause = `${col} >= ${param(unquote(raw))}::${type}`; break;
    case "lt": clause = `${col} < ${param(unquote(raw))}::${type}`; break;
    case "lte": clause = `${col} <= ${param(unquote(raw))}::${type}`; break;
    case "like": clause = `${col}::text like ${param(unquote(raw).replace(/\*/g, "%"))}`; break;
    case "ilike": clause = `${col}::text ilike ${param(unquote(raw).replace(/\*/g, "%"))}`; break;
    case "is": {
      const value = raw.toLowerCase();
      if (!["null", "true", "false", "unknown"].includes(value)) throw restError(400, "PGRST100", `bad is value ${raw}`);
      clause = `${col} is ${value}`;
      break;
    }
    case "in": {
      const inner = raw.replace(/^\(/, "").replace(/\)$/, "");
      const values = splitTopLevel(inner).map(unquote);
      clause = values.length === 0 ? "false" : `${col} = any(${param(values)}::${type}[])`;
      break;
    }
    case "cs": clause = `${col} @> ${param(raw)}::${type}`; break;
    case "cd": clause = `${col} <@ ${param(raw)}::${type}`; break;
    case "ov": clause = `${col} && ${param(raw)}::${type}`; break;
    default:
      throw restError(400, "PGRST100", `operador no soportado por el emulador: ${op}`);
  }
  return negate ? `not (${clause})` : clause;
}

/** or=(a.eq.1,b.ilike.*x*) */
function buildOr(table, value, params) {
  const inner = value.replace(/^\(/, "").replace(/\)$/, "");
  const conditions = splitTopLevel(inner).map((item) => {
    const dot = item.indexOf(".");
    return buildCondition(table, item.slice(0, dot), item.slice(dot + 1), params);
  });
  return conditions.length ? `(${conditions.join(" or ")})` : "true";
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function buildWhere(table, searchParams, params) {
  const clauses = [];
  for (const [key, value] of searchParams.entries()) {
    if (RESERVED.has(key)) continue;
    if (key === "or") clauses.push(buildOr(table, value, params));
    else if (key === "and") {
      const inner = value.replace(/^\(/, "").replace(/\)$/, "");
      for (const item of splitTopLevel(inner)) {
        const dot = item.indexOf(".");
        clauses.push(buildCondition(table, item.slice(0, dot), item.slice(dot + 1), params));
      }
    } else clauses.push(buildCondition(table, key, value, params));
  }
  return clauses.length ? `where ${clauses.join(" and ")}` : "";
}

function buildOrder(table, value) {
  if (!value) return "";
  const parts = splitTopLevel(value).map((item) => {
    const [column, ...mods] = item.split(".");
    columnType(table, column);
    let sqlPart = `t.${ident(column)}`;
    if (mods.includes("desc")) sqlPart += " desc";
    else sqlPart += " asc";
    if (mods.includes("nullsfirst")) sqlPart += " nulls first";
    if (mods.includes("nullslast")) sqlPart += " nulls last";
    return sqlPart;
  });
  return `order by ${parts.join(", ")}`;
}

/** select=*,alias:col,provider:providers(name,email) */
function buildSelect(table, value, alias = "t", depth = 0) {
  const items = splitTopLevel(value || "*");
  const out = [];
  for (const item of items) {
    const embed = item.match(/^(?:([a-zA-Z0-9_]+):)?([a-zA-Z0-9_]+)(?:!([a-zA-Z0-9_]+))?(?:!inner)?\((.*)\)$/s);
    if (embed) {
      const [, embedAlias, target, , inner] = embed;
      if (depth > 2) throw restError(400, "PGRST100", "embedding demasiado profundo");
      const childAlias = `e${depth}_${target}`;
      const toOne = meta.fks.find((fk) => fk.from_table === table && fk.to_table === target);
      const toMany = meta.fks.find((fk) => fk.from_table === target && fk.to_table === table);
      const innerSelect = buildSelect(target, inner, childAlias, depth + 1);
      if (toOne) {
        out.push(
          `(select row_to_json(x) from (select ${innerSelect} from ${ident(target)} ${childAlias} where ${childAlias}.${ident(toOne.to_col)} = ${alias}.${ident(toOne.from_col)}) x) as ${ident(embedAlias ?? target)}`,
        );
      } else if (toMany) {
        out.push(
          `(select coalesce(json_agg(x), '[]'::json) from (select ${innerSelect} from ${ident(target)} ${childAlias} where ${childAlias}.${ident(toMany.from_col)} = ${alias}.${ident(toMany.to_col)}) x) as ${ident(embedAlias ?? target)}`,
        );
      } else {
        throw restError(400, "PGRST200", `No hay relación entre ${table} y ${target}`);
      }
      continue;
    }
    if (item === "*") {
      out.push(`${alias}.*`);
      continue;
    }
    const [maybeAlias, maybeColumn] = item.includes(":") ? item.split(":") : [null, item];
    const column = maybeColumn.split("::")[0];
    columnType(table, column);
    out.push(`${alias}.${ident(column)} as ${ident(maybeAlias ?? column)}`);
  }
  return out.join(", ");
}

function claimsFor(req) {
  const token = bearer(req) ?? req.headers.apikey ?? null;
  if (!token) return { role: "anon" };
  const claims = verifyJwt(token);
  if (!claims) throw restError(401, "PGRST301", "JWT inválido o vencido");
  if (!["anon", "authenticated", "service_role"].includes(claims.role)) {
    throw restError(401, "PGRST301", `rol no permitido: ${claims.role}`);
  }
  return claims;
}

async function withRole(claims, fn) {
  return sql.begin(async (tx) => {
    await tx.unsafe(`set local role ${claims.role}`);
    await tx.unsafe("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims)]);
    return fn(tx);
  });
}

function parsePrefer(req) {
  const prefer = {};
  for (const part of String(req.headers.prefer ?? "").split(",")) {
    const [key, value] = part.trim().split("=");
    if (key) prefer[key] = value ?? true;
  }
  return prefer;
}

function pgErrorToRest(error, claims) {
  if (error.rest) return error.rest;
  const code = error.code ?? "XX000";
  let status = 400;
  if (code === "23505" || code === "23503") status = 409;
  else if (code === "42501") status = claims?.role === "anon" ? 401 : 403;
  else if (code === "P0001" || code.startsWith("22") || code.startsWith("23")) status = 400;
  else if (code.startsWith("42")) status = 400;
  else status = 500;
  return { status, body: { code, message: error.message, details: error.detail ?? null, hint: error.hint ?? null } };
}

async function handleRest(req, res) {
  const url = new URL(req.url, PUBLIC_URL);
  const resource = decodeURIComponent(url.pathname.replace(/^\/rest\/v1\/?/, ""));
  let claims;
  try {
    await loadMeta();
    claims = claimsFor(req);

    if (resource.startsWith("rpc/")) return await handleRpc(req, res, resource.slice(4), claims);

    const table = resource;
    if (!meta.tables.has(table)) {
      await loadMeta(true);
      if (!meta.tables.has(table)) throw restError(404, "PGRST205", `Could not find the table 'public.${table}'`);
    }
    const prefer = parsePrefer(req);
    const wantsObject = String(req.headers.accept ?? "").includes("application/vnd.pgrst.object+json");
    const selectList = url.searchParams.get("select");

    if (req.method === "GET" || req.method === "HEAD") {
      const params = [];
      const where = buildWhere(table, url.searchParams, params);
      const order = buildOrder(table, url.searchParams.get("order"));
      const limit = url.searchParams.get("limit");
      const offset = Number(url.searchParams.get("offset") ?? 0);
      const limitSql = limit !== null ? `limit ${Number(limit)}` : "";
      const offsetSql = offset ? `offset ${offset}` : "";
      const columns = buildSelect(table, selectList);
      const result = await withRole(claims, async (tx) => {
        const rows = await tx.unsafe(
          `select coalesce(json_agg(r), '[]'::json) as data from (select ${columns} from ${ident(table)} t ${where} ${order} ${limitSql} ${offsetSql}) r`,
          params,
        );
        let total = null;
        if (prefer.count) {
          const countRows = await tx.unsafe(`select count(*)::int as n from ${ident(table)} t ${where}`, params);
          total = countRows[0].n;
        }
        return { data: rows[0].data, total };
      });
      const data = result.data;
      const range = data.length === 0 ? "*" : `${offset}-${offset + data.length - 1}`;
      const headers = { "content-range": `${range}/${result.total ?? "*"}` };
      if (req.method === "HEAD") return send(res, 200, null, headers);
      if (wantsObject) {
        if (data.length !== 1) {
          return send(res, 406, {
            code: "PGRST116",
            message: "JSON object requested, multiple (or no) rows returned",
            details: `The result contains ${data.length} rows`,
            hint: null,
          });
        }
        return send(res, 200, data[0], headers);
      }
      return send(res, 200, data, headers);
    }

    if (req.method === "POST") {
      const body = await readJson(req);
      const rows = Array.isArray(body) ? body : [body];
      if (rows.length === 0) return send(res, 201, []);
      const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
      keys.forEach((key) => columnType(table, key));
      const columnList = keys.map(ident).join(", ");
      let conflict = "";
      if (prefer.resolution) {
        const onConflict = (url.searchParams.get("on_conflict") ?? "id").split(",").map((c) => c.trim());
        onConflict.forEach((c) => columnType(table, c));
        if (prefer.resolution === "ignore-duplicates") {
          conflict = `on conflict (${onConflict.map(ident).join(", ")}) do nothing`;
        } else {
          const updates = keys.filter((k) => !onConflict.includes(k)).map((k) => `${ident(k)} = excluded.${ident(k)}`);
          conflict = updates.length
            ? `on conflict (${onConflict.map(ident).join(", ")}) do update set ${updates.join(", ")}`
            : `on conflict (${onConflict.map(ident).join(", ")}) do nothing`;
        }
      }
      const returning = prefer.return === "representation";
      const data = await withRole(claims, async (tx) => {
        const insert = `insert into ${ident(table)} (${columnList}) select ${columnList} from json_populate_recordset(null::${ident(table)}, $1::text::json) ${conflict} returning *`;
        if (!returning) {
          await tx.unsafe(insert, [JSON.stringify(rows)]);
          return null;
        }
        const out = await tx.unsafe(
          `with t as (${insert}) select coalesce(json_agg(r), '[]'::json) as data from (select ${buildSelect(table, selectList)} from t) r`,
          [JSON.stringify(rows)],
        );
        return out[0].data;
      });
      if (!returning) return send(res, 201, null);
      if (wantsObject) return send(res, 201, data[0] ?? null);
      return send(res, 201, data);
    }

    if (req.method === "PATCH") {
      const body = await readJson(req);
      const keys = Object.keys(body);
      keys.forEach((key) => columnType(table, key));
      const params = [JSON.stringify(body)];
      const where = buildWhere(table, url.searchParams, params);
      const sets = keys.map((k) => `${ident(k)} = (json_populate_record(null::${ident(table)}, $1::text::json)).${ident(k)}`);
      const returning = prefer.return === "representation";
      const data = await withRole(claims, async (tx) => {
        const update = `update ${ident(table)} t set ${sets.join(", ")} ${where} returning t.*`;
        const out = await tx.unsafe(
          `with t as (${update}) select coalesce(json_agg(r), '[]'::json) as data from (select ${buildSelect(table, selectList)} from t) r`,
          params,
        );
        return out[0].data;
      });
      if (!returning) return send(res, 204, null);
      if (wantsObject) {
        if (data.length !== 1) return send(res, 406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${data.length} rows`, hint: null });
        return send(res, 200, data[0]);
      }
      return send(res, 200, data);
    }

    if (req.method === "DELETE") {
      const params = [];
      const where = buildWhere(table, url.searchParams, params);
      const returning = prefer.return === "representation";
      const data = await withRole(claims, async (tx) => {
        const out = await tx.unsafe(
          `with t as (delete from ${ident(table)} t ${where} returning t.*) select coalesce(json_agg(r), '[]'::json) as data from (select ${buildSelect(table, selectList)} from t) r`,
          params,
        );
        return out[0].data;
      });
      if (!returning) return send(res, 204, null);
      return send(res, 200, data);
    }

    return send(res, 405, { code: "PGRST117", message: "método no soportado" });
  } catch (error) {
    const { status, body } = pgErrorToRest(error, claims);
    if (status >= 500) console.error("[rest]", error);
    return send(res, status, body);
  }
}

async function handleRpc(req, res, name, claims) {
  let fn = meta.functions.get(name);
  if (!fn) {
    await loadMeta(true);
    fn = meta.functions.get(name);
    if (!fn) throw restError(404, "PGRST202", `Could not find the function public.${name}`);
  }
  const body = req.method === "POST" ? await readJson(req) : Object.fromEntries(new URL(req.url, PUBLIC_URL).searchParams);
  const args = [];
  for (const [key, value] of Object.entries(body)) {
    const index = fn.argnames.indexOf(key);
    if (index === -1) throw restError(404, "PGRST202", `La función ${name} no tiene el argumento ${key}`);
    const type = fn.argtypes[index];
    if (value === null) {
      args.push(`${ident(key)} => null::${type}`);
    } else if (type.endsWith("[]")) {
      args.push(`${ident(key)} => array(select json_array_elements_text(($1::text::json)->${sqlString(key)}))::${type}`);
    } else if (type === "json" || type === "jsonb") {
      args.push(`${ident(key)} => (($1::text::json)->${sqlString(key)})::${type}`);
    } else {
      args.push(`${ident(key)} => (($1::text::json)->>${sqlString(key)})::${type}`);
    }
  }
  const call = `${ident(name)}(${args.join(", ")})`;
  let query;
  if (fn.retset) query = `select coalesce(json_agg(r), '[]'::json) as data from ${call} r`;
  else if (fn.rettyptype === "c") query = `select row_to_json(r) as data from ${call} r`;
  else query = `select to_json(${call}) as data`;
  const data = await withRole(claims, async (tx) => (await tx.unsafe(query, [JSON.stringify(body)]))[0].data);
  return send(res, 200, data);
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

// ---------------------------------------------------------------- GoTrue
async function ensureAuthTables() {
  await sql.unsafe(`
    create schema if not exists local_dev;
    create table if not exists local_dev.auth_users (
      id uuid primary key default gen_random_uuid(),
      email text unique not null,
      created_at timestamptz not null default now(),
      last_sign_in_at timestamptz
    );
    create table if not exists local_dev.auth_tokens (
      token text primary key,
      kind text not null,
      user_id uuid not null references local_dev.auth_users (id) on delete cascade,
      code_challenge text,
      redirect_to text,
      used boolean not null default false,
      created_at timestamptz not null default now()
    );
  `);
}

function userJson(user) {
  const created = new Date(user.created_at).toISOString();
  return {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: created,
    confirmed_at: created,
    phone: "",
    last_sign_in_at: user.last_sign_in_at ? new Date(user.last_sign_in_at).toISOString() : created,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
    identities: [],
    created_at: created,
    updated_at: created,
    is_anonymous: false,
  };
}

async function createSession(user) {
  const now = Math.floor(Date.now() / 1000);
  const sessionId = crypto.randomUUID();
  const accessToken = signJwt({
    aud: "authenticated",
    exp: now + 3600,
    iat: now,
    iss: `${PUBLIC_URL}/auth/v1`,
    sub: user.id,
    email: user.email,
    phone: "",
    role: "authenticated",
    aal: "aal1",
    amr: [{ method: "otp", timestamp: now }],
    session_id: sessionId,
    is_anonymous: false,
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: {},
  });
  const refreshToken = crypto.randomBytes(24).toString("hex");
  await sql`insert into local_dev.auth_tokens (token, kind, user_id) values (${refreshToken}, 'refresh', ${user.id})`;
  await sql`update local_dev.auth_users set last_sign_in_at = now() where id = ${user.id}`;
  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: refreshToken,
    user: userJson(user),
  };
}

async function findOrCreateUser(email, create = true) {
  const normalized = String(email).trim().toLowerCase();
  const [existing] = await sql`select * from local_dev.auth_users where email = ${normalized}`;
  if (existing) return existing;
  if (!create) return null;
  const [created] = await sql`insert into local_dev.auth_users (email) values (${normalized}) returning *`;
  return created;
}

async function consumeToken(token, kinds) {
  const [row] = await sql`
    update local_dev.auth_tokens set used = true
    where token = ${token} and kind = any(${kinds}) and not used and created_at > now() - interval '1 hour'
    returning *`;
  if (!row) return null;
  const [user] = await sql`select * from local_dev.auth_users where id = ${row.user_id}`;
  return { row, user };
}

function writeMail(to, subject, text) {
  const file = path.join(MAIL_DIR, `${Date.now()}-${crypto.randomUUID()}.eml`);
  fs.writeFileSync(file, `To: ${to}\nSubject: ${subject}\n\n${text}\n`);
  return file;
}

async function handleAuth(req, res) {
  const url = new URL(req.url, PUBLIC_URL);
  const route = url.pathname.replace(/^\/auth\/v1/, "");
  try {
    if (route === "/health") return send(res, 200, { name: "GoTrue (emulador local)", version: "local" });
    if (route === "/settings") {
      return send(res, 200, { external: { email: true }, disable_signup: false, mailer_autoconfirm: true });
    }

    if (route === "/otp" && req.method === "POST") {
      const body = await readJson(req);
      if (!body.email) return send(res, 400, { code: 400, error_code: "validation_failed", msg: "email requerido" });
      const user = await findOrCreateUser(body.email, body.create_user !== false);
      if (!user) return send(res, 422, { code: 422, error_code: "otp_disabled", msg: "Signups not allowed for otp" });
      const token = crypto.randomBytes(20).toString("hex");
      const redirectTo = url.searchParams.get("redirect_to") ?? SITE_URL;
      await sql`
        insert into local_dev.auth_tokens (token, kind, user_id, code_challenge, redirect_to)
        values (${token}, 'magiclink', ${user.id}, ${body.code_challenge ?? null}, ${redirectTo})`;
      const link = `${PUBLIC_URL}/auth/v1/verify?token=${token}&type=magiclink&redirect_to=${encodeURIComponent(redirectTo)}`;
      const file = writeMail(user.email, "Your magic link", `Link: ${link}\nToken hash: ${token}\n`);
      console.log(`[auth] magic link para ${user.email} → ${file}`);
      return send(res, 200, {});
    }

    if (route === "/verify" && req.method === "GET") {
      const token = url.searchParams.get("token") ?? "";
      const redirectTo = url.searchParams.get("redirect_to") ?? SITE_URL;
      const consumed = await consumeToken(token, ["magiclink", "signup", "recovery", "invite"]);
      if (!consumed) {
        res.writeHead(303, { location: `${redirectTo}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`, ...CORS });
        return res.end();
      }
      const target = consumed.row.redirect_to ?? redirectTo;
      if (consumed.row.code_challenge) {
        const code = crypto.randomUUID();
        await sql`
          insert into local_dev.auth_tokens (token, kind, user_id, code_challenge)
          values (${code}, 'pkce', ${consumed.user.id}, ${consumed.row.code_challenge})`;
        const location = new URL(target);
        location.searchParams.set("code", code);
        res.writeHead(303, { location: location.toString(), ...CORS });
        return res.end();
      }
      const session = await createSession(consumed.user);
      const fragment = new URLSearchParams({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_in: String(session.expires_in),
        expires_at: String(session.expires_at),
        token_type: "bearer",
        type: "magiclink",
      });
      res.writeHead(303, { location: `${target}#${fragment}`, ...CORS });
      return res.end();
    }

    if (route === "/verify" && req.method === "POST") {
      const body = await readJson(req);
      const consumed = await consumeToken(body.token_hash ?? body.token ?? "", ["magiclink", "signup", "recovery", "invite"]);
      if (!consumed) return send(res, 403, { code: 403, error_code: "otp_expired", msg: "Token has expired or is invalid" });
      return send(res, 200, await createSession(consumed.user));
    }

    if (route === "/token" && req.method === "POST") {
      const grant = url.searchParams.get("grant_type");
      const body = await readJson(req);
      if (grant === "pkce") {
        const consumed = await consumeToken(body.auth_code ?? "", ["pkce"]);
        if (!consumed) return send(res, 400, { code: 400, error_code: "flow_state_not_found", msg: "invalid flow state" });
        const challenge = crypto.createHash("sha256").update(String(body.code_verifier ?? "")).digest("base64url");
        if (consumed.row.code_challenge && challenge !== consumed.row.code_challenge) {
          return send(res, 400, { code: 400, error_code: "bad_code_verifier", msg: "code challenge does not match" });
        }
        return send(res, 200, await createSession(consumed.user));
      }
      if (grant === "refresh_token") {
        const consumed = await consumeToken(body.refresh_token ?? "", ["refresh"]);
        if (!consumed) return send(res, 400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
        return send(res, 200, await createSession(consumed.user));
      }
      return send(res, 400, { code: 400, error_code: "unsupported_grant_type", msg: `grant ${grant} no soportado` });
    }

    if (route === "/user" && req.method === "GET") {
      const claims = verifyJwt(bearer(req));
      if (!claims?.sub) return send(res, 403, { code: 403, error_code: "bad_jwt", msg: "invalid JWT" });
      const [user] = await sql`select * from local_dev.auth_users where id = ${claims.sub}`;
      if (!user) return send(res, 403, { code: 403, error_code: "user_not_found", msg: "User from sub claim in JWT does not exist" });
      return send(res, 200, userJson(user));
    }

    if (route === "/logout" && req.method === "POST") return send(res, 204, null);

    if (route === "/admin/generate_link" && req.method === "POST") {
      const claims = verifyJwt(bearer(req));
      if (claims?.role !== "service_role") return send(res, 403, { code: 403, msg: "User not allowed" });
      const body = await readJson(req);
      const user = await findOrCreateUser(body.email);
      const token = crypto.randomBytes(20).toString("hex");
      const redirectTo = url.searchParams.get("redirect_to") ?? body.redirect_to ?? SITE_URL;
      await sql`insert into local_dev.auth_tokens (token, kind, user_id, redirect_to) values (${token}, 'magiclink', ${user.id}, ${redirectTo})`;
      return send(res, 200, {
        ...userJson(user),
        action_link: `${PUBLIC_URL}/auth/v1/verify?token=${token}&type=magiclink&redirect_to=${encodeURIComponent(redirectTo)}`,
        email_otp: "000000",
        hashed_token: token,
        redirect_to: redirectTo,
        verification_type: "magiclink",
      });
    }

    return send(res, 404, { code: 404, msg: `auth emulado: ruta no soportada ${req.method} ${route}` });
  } catch (error) {
    console.error("[auth]", error);
    return send(res, 500, { code: 500, msg: error instanceof Error ? error.message : String(error) });
  }
}

// ---------------------------------------------------------------- Storage
const MIME = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".avif": "image/avif", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
};

function objectPath(bucket, key) {
  const base = path.resolve(STORAGE_DIR, bucket);
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("ruta inválida");
  return full;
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
      if (typeof value !== "string") return { data: Buffer.from(await value.arrayBuffer()), type: value.type || "application/octet-stream" };
    }
    throw new Error("no hay archivo en el formulario");
  }
  return { data: Buffer.from(await request.arrayBuffer()), type: contentType };
}

function saveObject(bucket, key, upload) {
  const file = objectPath(bucket, key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, upload.data);
  fs.writeFileSync(`${file}.meta.json`, JSON.stringify({ contentType: upload.type }));
}

async function handleStorage(req, res) {
  const url = new URL(req.url, PUBLIC_URL);
  const route = url.pathname.replace(/^\/storage\/v1/, "");
  try {
    let match = route.match(/^\/object\/public\/([^/]+)\/(.+)$/);
    if (match && (req.method === "GET" || req.method === "HEAD")) {
      const file = objectPath(match[1], decodeURIComponent(match[2]));
      if (!fs.existsSync(file)) return send(res, 404, { statusCode: "404", error: "not_found", message: "Object not found" });
      let type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
      if (fs.existsSync(`${file}.meta.json`)) type = JSON.parse(fs.readFileSync(`${file}.meta.json`, "utf8")).contentType;
      res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=3600", ...CORS });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(file).pipe(res);
    }

    match = route.match(/^\/object\/upload\/sign\/([^/]+)\/(.+)$/);
    if (match && req.method === "POST") {
      if (verifyJwt(bearer(req))?.role !== "service_role") return send(res, 403, { message: "Unauthorized" });
      const key = decodeURIComponent(match[2]);
      const token = signJwt({ bucket: match[1], key, exp: Math.floor(Date.now() / 1000) + 7200 });
      return send(res, 200, { url: `/object/upload/sign/${match[1]}/${encodeURI(key)}?token=${token}`, token });
    }
    if (match && req.method === "PUT") {
      const claims = verifyJwt(url.searchParams.get("token"));
      const key = decodeURIComponent(match[2]);
      if (!claims || claims.bucket !== match[1] || claims.key !== key) return send(res, 400, { message: "Invalid signature" });
      saveObject(match[1], key, await readUpload(req));
      return send(res, 200, { Key: `${match[1]}/${key}` });
    }

    match = route.match(/^\/object\/([^/]+)\/(.+)$/);
    if (match && (req.method === "POST" || req.method === "PUT")) {
      if (verifyJwt(bearer(req))?.role !== "service_role") return send(res, 403, { message: "Unauthorized" });
      const key = decodeURIComponent(match[2]);
      saveObject(match[1], key, await readUpload(req));
      return send(res, 200, { Key: `${match[1]}/${key}` });
    }

    match = route.match(/^\/object\/([^/]+)$/);
    if (match && req.method === "DELETE") {
      if (verifyJwt(bearer(req))?.role !== "service_role") return send(res, 403, { message: "Unauthorized" });
      const { prefixes = [] } = await readJson(req);
      const removed = [];
      for (const prefix of prefixes) {
        const file = objectPath(match[1], prefix);
        if (fs.existsSync(file)) {
          fs.rmSync(file);
          fs.rmSync(`${file}.meta.json`, { force: true });
          removed.push({ name: prefix });
        }
      }
      return send(res, 200, removed);
    }
    return send(res, 404, { message: `storage emulado: ruta no soportada ${req.method} ${route}` });
  } catch (error) {
    return send(res, 400, { message: error instanceof Error ? error.message : String(error) });
  }
}

// ---------------------------------------------------------------- servidor
await ensureAuthTables();
await loadMeta();

http
  .createServer((req, res) => {
    if (req.method === "OPTIONS") return send(res, 204, null);
    const pathname = new URL(req.url, PUBLIC_URL).pathname;
    if (pathname.startsWith("/rest/v1")) return void handleRest(req, res);
    if (pathname.startsWith("/auth/v1")) return void handleAuth(req, res);
    if (pathname.startsWith("/storage/v1")) return void handleStorage(req, res);
    if (pathname === "/__reload") {
      return void loadMeta(true).then(() => send(res, 200, { reloaded: true }));
    }
    return send(res, 404, { message: "not found" });
  })
  .listen(PORT, "127.0.0.1", () => {
    console.log(`Emulador de Supabase en ${PUBLIC_URL} (Postgres: ${DATABASE_URL.replace(/:[^:@/]+@/, ":***@")})`);
  });
