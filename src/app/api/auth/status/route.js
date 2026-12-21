import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSettings } from "@/lib/localDb";
import { isOidcConfigured } from "@/lib/auth/oidc";
import { isSamlConfigured } from "@/lib/auth/saml.js";
import { getDashboardAuthSession } from "@/lib/auth/dashboardSession";
import { isPgAuthConfigured } from "@/lib/auth/pgAuth";

export async function GET() {
  try {
    const settings = await getSettings();
    const cookieStore = await cookies();
    const session = await getDashboardAuthSession(cookieStore.get("auth_token")?.value);
    const requireLogin = settings.requireLogin !== false;
    const authMode = settings.authMode || "password";
    const ssoType = settings.ssoType || "oidc";
    const oidcName = String(session?.oidcName || "").trim();
    const oidcEmail = String(session?.oidcEmail || "").trim();
    const samlName = String(session?.samlName || "").trim();
    const samlEmail = String(session?.samlEmail || "").trim();
    const pgUsername = String(session?.username || "").trim();

    // OLD: const displayName =
    // OLD:   samlName ||
    // OLD:   samlEmail ||
    // OLD:   oidcName ||
    // OLD:   oidcEmail ||
    // OLD:   (session?.saml ? "SAML user" : session?.oidc ? "OIDC user" : "Password user");
    const displayName =
      samlName ||
      samlEmail ||
      oidcName ||
      oidcEmail ||
      pgUsername ||
      (session?.saml ? "SAML user" : session?.oidc ? "OIDC user" : "PostgreSQL user");

    // OLD: const loginMethod = session?.saml ? "SAML" : session?.oidc ? "OIDC" : "Password";
    const loginMethod = session?.saml
      ? "SAML"
      : session?.oidc
      ? "OIDC"
      : session?.authMethod === "postgresql" || pgUsername
      ? "PostgreSQL"
      : "Password";

    return NextResponse.json({
      requireLogin,
      authMode,
      ssoType,
      oidcConfigured: isOidcConfigured(settings),
      oidcLoginLabel: (settings.oidcLoginLabel || "Sign in with OIDC").trim() || "Sign in with OIDC",
      samlConfigured: isSamlConfigured(settings),
      samlLoginLabel: (settings.samlLoginLabel || "Sign in with SAML SSO").trim() || "Sign in with SAML SSO",
      pgAuthConfigured: isPgAuthConfigured(),
      hasPassword: !!settings.password,
      username: pgUsername || null,
      displayName,
      loginMethod,
      authenticated: !!session,
      oidcName: oidcName || null,
      oidcEmail: oidcEmail || null,
      oidcLogin: !!session?.oidc,
      samlName: samlName || null,
      samlEmail: samlEmail || null,
      samlLogin: !!session?.saml,
    });
  } catch {
    return NextResponse.json({
      requireLogin: true,
      authMode: "password",
      ssoType: "oidc",
      oidcConfigured: false,
      oidcLoginLabel: "Sign in with OIDC",
      samlConfigured: false,
      samlLoginLabel: "Sign in with SAML SSO",
      pgAuthConfigured: false,
      hasPassword: false,
      username: null,
      displayName: "PostgreSQL user",
      loginMethod: "PostgreSQL",
      authenticated: false,
      oidcName: null,
      oidcEmail: null,
      oidcLogin: false,
      samlName: null,
      samlEmail: null,
      samlLogin: false,
    });
  }
}
