import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  getPgAuthConfig,
  isPgAuthConfigured,
  timingSafePlaintextEqual,
  verifyPgUser,
} from "@/lib/auth/pgAuth";

const ENV_KEYS = [
  "PG_AUTH_URL",
  "PG_AUTH_HOST",
  "PG_AUTH_PORT",
  "PG_AUTH_DATABASE",
  "PG_AUTH_USER",
  "PG_AUTH_PASSWORD",
  "PG_AUTH_SSL",
  "PG_AUTH_SCHEMA",
  "PG_AUTH_TABLE",
];

let savedEnv;

beforeEach(() => {
  savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  for (const k of ENV_KEYS) delete process.env[k];
});

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

describe("PostgreSQL authentication helper (pgAuth)", () => {
  it("uses 100.122.77.10:2345 and public.users defaults", () => {
    const cfg = getPgAuthConfig();
    expect(cfg.host).toBe("100.122.77.10");
    expect(cfg.port).toBe(2345);
    expect(cfg.schema).toBe("public");
    expect(cfg.table).toBe("users");
    expect(cfg.ssl).toBe(false);
    expect(isPgAuthConfigured(cfg)).toBe(false);
  });

  it("reports configured when database and user are set", () => {
    process.env.PG_AUTH_DATABASE = "ihome_db";
    process.env.PG_AUTH_USER = "postgres";
    process.env.PG_AUTH_PASSWORD = "secret";
    expect(isPgAuthConfigured()).toBe(true);
  });

  it("verifies plaintext passwords in constant time", () => {
    expect(timingSafePlaintextEqual("MySecret123", "MySecret123")).toBe(true);
    expect(timingSafePlaintextEqual("MySecret123", "MySecret124")).toBe(false);
    expect(timingSafePlaintextEqual("short", "much-longer-password")).toBe(false);
  });

  it("returns 503 when PostgreSQL credentials are missing", async () => {
    const res = await verifyPgUser("admin", "secret");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(503);
  });

  it("rejects invalid SQL identifiers for schema or table", async () => {
    process.env.PG_AUTH_TABLE = "users; DROP TABLE users;--";
    const res = await verifyPgUser("admin", "secret", {
      queryFn: async () => ({ rows: [] }),
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(500);
  });

  it("queries parameterized username and authenticates plaintext password", async () => {
    let seenSql = "";
    let seenParams = [];
    const queryFn = async (sql, params) => {
      seenSql = sql;
      seenParams = params;
      if (params[0] === "alice") {
        return { rows: [{ username: "alice", password: "alice-password" }] };
      }
      return { rows: [] };
    };

    const ok = await verifyPgUser(" alice ", "alice-password", { queryFn });
    expect(seenSql).toBe('SELECT "username", "password" FROM "public"."users" WHERE "username" = $1 LIMIT 1');
    expect(seenParams).toEqual(["alice"]);
    expect(ok).toEqual({ ok: true, user: { username: "alice" } });

    const badPass = await verifyPgUser("alice", "wrong-password", { queryFn });
    expect(badPass).toEqual({ ok: false, status: 401, error: "Invalid username or password." });

    const missingUser = await verifyPgUser("bob", "alice-password", { queryFn });
    expect(missingUser).toEqual({ ok: false, status: 401, error: "Invalid username or password." });
  });

  it("returns 503 when PostgreSQL server is unreachable", async () => {
    const res = await verifyPgUser("alice", "alice-password", {
      queryFn: async () => {
        throw new Error("connect ETIMEDOUT 100.122.77.10:2345");
      },
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(503);
  });
});
