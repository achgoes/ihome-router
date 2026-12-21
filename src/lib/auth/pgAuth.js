import crypto from "node:crypto";

const DEFAULT_PG_HOST = "100.122.77.10";
const DEFAULT_PG_PORT = 2345;
const DEFAULT_PG_SCHEMA = "public";
const DEFAULT_PG_TABLE = "users";
const VALID_IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function getPgAuthConfig() {
  const connectionString = (process.env.PG_AUTH_URL || "").trim();
  const host = (process.env.PG_AUTH_HOST || DEFAULT_PG_HOST).trim();
  const portRaw = Number(process.env.PG_AUTH_PORT || DEFAULT_PG_PORT);
  const port = Number.isInteger(portRaw) && portRaw > 0 ? portRaw : DEFAULT_PG_PORT;
  const database = (process.env.PG_AUTH_DATABASE || "").trim();
  const user = (process.env.PG_AUTH_USER || "").trim();
  const password = process.env.PG_AUTH_PASSWORD ?? "";
  const ssl = process.env.PG_AUTH_SSL === "true" ? { rejectUnauthorized: false } : false;
  const schema = (process.env.PG_AUTH_SCHEMA || DEFAULT_PG_SCHEMA).trim();
  const table = (process.env.PG_AUTH_TABLE || DEFAULT_PG_TABLE).trim();

  return {
    connectionString,
    host,
    port,
    database,
    user,
    password,
    ssl,
    schema,
    table,
  };
}

export function isPgAuthConfigured(config = getPgAuthConfig()) {
  if (config.connectionString) return true;
  return Boolean(config.host && config.port && config.database && config.user);
}

export function timingSafePlaintextEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

async function getPool(config) {
  const signature = JSON.stringify({
    connectionString: config.connectionString,
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    ssl: Boolean(config.ssl),
  });

  if (globalThis._pgAuthPoolState?.signature === signature && globalThis._pgAuthPoolState?.pool) {
    return globalThis._pgAuthPoolState.pool;
  }

  if (globalThis._pgAuthPoolState?.pool) {
    try {
      await globalThis._pgAuthPoolState.pool.end();
    } catch {
      // ignore pool close errors on config reload
    }
  }

  const { Pool } = await import("pg");
  const poolConfig = config.connectionString
    ? {
        connectionString: config.connectionString,
        ssl: config.ssl,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      }
    : {
        host: config.host,
        port: config.port,
        database: config.database,
        user: config.user,
        password: config.password,
        ssl: config.ssl,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 5000,
      };

  const pool = new Pool(poolConfig);
  pool.on("error", (err) => {
    console.error("[PG-AUTH] Unexpected pool error:", err?.message || err);
  });

  globalThis._pgAuthPoolState = { signature, pool };
  return pool;
}

/**
 * Verify dashboard login credentials against PostgreSQL `users(username, password)` (plaintext).
 */
export async function verifyPgUser(username, password, options = {}) {
  const cleanUsername = typeof username === "string" ? username.trim() : "";
  if (!cleanUsername || typeof password !== "string" || !password) {
    return { ok: false, status: 400, error: "Username and password are required." };
  }

  const config = options.config || getPgAuthConfig();
  if (!VALID_IDENTIFIER_RE.test(config.schema) || !VALID_IDENTIFIER_RE.test(config.table)) {
    return { ok: false, status: 500, error: "Invalid PostgreSQL schema or table configuration." };
  }

  if (!options.queryFn && !isPgAuthConfigured(config)) {
    return {
      ok: false,
      status: 503,
      error: "PostgreSQL authentication is not configured. Set PG_AUTH_DATABASE, PG_AUTH_USER, and PG_AUTH_PASSWORD.",
    };
  }

  const sql = `SELECT "username", "password" FROM "${config.schema}"."${config.table}" WHERE "username" = $1 LIMIT 1`;

  let result;
  try {
    if (options.queryFn) {
      result = await options.queryFn(sql, [cleanUsername]);
    } else {
      const pool = await getPool(config);
      result = await pool.query(sql, [cleanUsername]);
    }
  } catch (err) {
    console.error("[PG-AUTH] Database query failed:", err?.message || err);
    return {
      ok: false,
      status: 503,
      error: "Unable to connect to PostgreSQL authentication server.",
    };
  }

  const row = result?.rows?.[0];
  if (!row || typeof row.password !== "string") {
    return { ok: false, status: 401, error: "Invalid username or password." };
  }

  if (!timingSafePlaintextEqual(password, row.password)) {
    return { ok: false, status: 401, error: "Invalid username or password." };
  }

  return {
    ok: true,
    user: {
      username: String(row.username || cleanUsername),
    },
  };
}
