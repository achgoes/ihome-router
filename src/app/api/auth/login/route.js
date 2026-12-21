import { NextResponse } from "next/server";
import { getSettings } from "@/lib/localDb";
// OLD: import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { setDashboardAuthCookie } from "@/lib/auth/dashboardSession";
import { verifyPgUser } from "@/lib/auth/pgAuth";
import { isOidcConfigured } from "@/lib/auth/oidc";
import { isSamlConfigured } from "@/lib/auth/saml.js";
import { checkLock, recordFail, recordSuccess, getClientIp } from "@/lib/auth/loginLimiter";
// OLD: import { isLocalRequest } from "@/dashboardGuard";

// OLD: const RESET_HINT = "Forgot password? Reset to default via 9Router CLI → Settings → Reset Password to Default.";
// OLD: const RESET_HINT = "Forgot password? Reset to default via iHome-Router CLI (command: 9router) → Settings → Reset Password to Default.";
const RESET_HINT = "Too many failed attempts. Please contact your PostgreSQL administrator or wait for lockout to expire.";
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function isTunnelRequest(request, settings) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const tunnelHost = settings.tunnelUrl ? new URL(settings.tunnelUrl).hostname.toLowerCase() : "";
  const tailscaleHost = settings.tailscaleUrl ? new URL(settings.tailscaleUrl).hostname.toLowerCase() : "";
  return (tunnelHost && host === tunnelHost) || (tailscaleHost && host === tailscaleHost);
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const lock = checkLock(ip);
    if (lock.locked) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${lock.retryAfter}s. ${RESET_HINT}`, retryAfter: lock.retryAfter, resetHint: RESET_HINT },
        { status: 429, headers: { "Retry-After": String(lock.retryAfter) } }
      );
    }

    // OLD: const { password } = await request.json();
    const { username, password } = await request.json();
    const settings = await getSettings();

    // Block login via tunnel/tailscale if dashboard access is disabled
    if (isTunnelRequest(request, settings) && settings.tunnelDashboardAccess !== true) {
      return NextResponse.json({ error: "Dashboard access via tunnel is disabled" }, { status: 403 });
    }

    if (settings.authMode === "sso" || settings.authMode === "saml" || settings.authMode === "oidc") {
      const ssoType = settings.ssoType || (settings.authMode === "saml" ? "saml" : "oidc");
      if (ssoType === "saml" && isSamlConfigured(settings)) {
        return NextResponse.json({ error: "Password login is disabled. Use SAML SSO sign in." }, { status: 403 });
      }
      if (ssoType === "oidc" && isOidcConfigured(settings)) {
        return NextResponse.json({ error: "Password login is disabled. Use OIDC sign in." }, { status: 403 });
      }
    }

    // Mandatory PostgreSQL authentication against users(username, password)
    // OLD: local SQLite password / INITIAL_PASSWORD / default "123456" check removed in favor of PostgreSQL
    // OLD: let isValid = false;
    // OLD: if (storedHash) { isValid = await bcrypt.compare(password, storedHash); }
    // OLD: else { const initialPassword = process.env.INITIAL_PASSWORD || "123456"; isValid = password === initialPassword; }
    const authResult = await verifyPgUser(username, password);

    if (authResult.ok) {
      recordSuccess(ip);
      const cookieStore = await cookies();
      await setDashboardAuthCookie(cookieStore, request, {
        authMethod: "postgresql",
        username: authResult.user.username,
      });

      return NextResponse.json(
        { success: true, mustChangePassword: false, username: authResult.user.username },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (authResult.status !== 401) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status, headers: NO_STORE_HEADERS }
      );
    }

    const { remainingBeforeLock } = recordFail(ip);
    const postLock = checkLock(ip);
    if (postLock.locked) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${postLock.retryAfter}s. ${RESET_HINT}`, retryAfter: postLock.retryAfter, resetHint: RESET_HINT },
        { status: 429, headers: { "Retry-After": String(postLock.retryAfter) } }
      );
    }
    return NextResponse.json(
      { error: `Invalid username or password. ${remainingBeforeLock} attempt(s) left before lockout.`, remainingBeforeLock },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
