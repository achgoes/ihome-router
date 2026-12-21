"use client";

// OLD: import { useState, useEffect } from "react";
// OLD: import Card from "@/shared/components/Card";
import { useState, useEffect, useId } from "react";
import Button from "@/shared/components/Button";
import Input from "@/shared/components/Input";
import ThemeToggle from "@/shared/components/ThemeToggle";
import HeaderLanguage from "@/shared/components/HeaderLanguage";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [resetHint, setResetHint] = useState("");
  const [retryAfter, setRetryAfter] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasPassword, setHasPassword] = useState(null);
  const [pgAuthConfigured, setPgAuthConfigured] = useState(true);
  const [authMode, setAuthMode] = useState("password");
  const [ssoType, setSsoType] = useState("oidc");
  const [oidcConfigured, setOidcConfigured] = useState(false);
  const [oidcLoginLabel, setOidcLoginLabel] = useState("Sign in with OIDC");
  const [samlConfigured, setSamlConfigured] = useState(false);
  const [samlLoginLabel, setSamlLoginLabel] = useState("Sign in with SAML SSO");
  const [mustChange, setMustChange] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const usernameInputId = useId();
  const passwordInputId = useId();
  const passwordErrorId = `${passwordInputId}-error`;

  // Countdown for rate-limit
  useEffect(() => {
    if (retryAfter <= 0) return;
    const id = setInterval(() => setRetryAfter((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [retryAfter]);

  useEffect(() => {
    async function checkAuth() {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

      try {
        const res = await fetch(`${baseUrl}/api/auth/status`, {
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          if (data.authenticated === true || data.requireLogin === false) {
            window.location.assign("/dashboard");
            return;
          }
          setHasPassword(!!data.hasPassword);
          setPgAuthConfigured(data.pgAuthConfigured !== false);
          setAuthMode(data.authMode || "password");
          setSsoType(data.ssoType || "oidc");
          setOidcConfigured(data.oidcConfigured === true);
          setOidcLoginLabel(data.oidcLoginLabel || "Sign in with OIDC");
          setSamlConfigured(data.samlConfigured === true);
          setSamlLoginLabel(data.samlLoginLabel || "Sign in with SAML SSO");
        } else {
          // Safe fallback on non-OK response to avoid infinite loading state.
          setHasPassword(true);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        setHasPassword(true);
      }
    }
    checkAuth();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResetHint("");

    try {
      // OLD: body: JSON.stringify({ password }),
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.mustChangePassword) {
          setMustChange(true);
          return;
        }
        window.location.assign("/dashboard");
      } else {
        const data = await res.json();
        setError(data.error || "Invalid password");
        if (data.resetHint) setResetHint(data.resetHint);
        if (data.retryAfter) setRetryAfter(Number(data.retryAfter));
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Force a new password before entering the dashboard (default + remote).
  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: password, newPassword }),
      });
      if (res.ok) {
        window.location.assign("/dashboard");
      } else {
        const data = await res.json();
        setError(data.error || "Failed to set password");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOidcLogin = () => {
    window.location.href = "/api/auth/oidc/start";
  };

  const handleSamlLogin = () => {
    window.location.href = "/api/auth/saml/start";
  };

  const isSsoEnabled = ["sso", "oidc", "saml", "both"].includes(authMode);
  const activeSsoType = ssoType || (authMode === "saml" ? "saml" : "oidc");

  const samlAvailable = isSsoEnabled && activeSsoType === "saml" && samlConfigured;
  const oidcAvailable = isSsoEnabled && activeSsoType === "oidc" && oidcConfigured;
  const ssoAvailable = samlAvailable || oidcAvailable;

  const passwordAvailable = authMode === "password" || authMode === "both" || !ssoAvailable;

  // Show loading state while checking password
  if (hasPassword === null) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-bg lg-app-shell p-4">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-text-muted mt-4">Loading...</p>
        </div>
      </div>
    );
  }

  // OLD: previous login layout with separate outer logo + Card
  // return ( ... );
  return (
    <div className="min-h-dvh flex items-center justify-center bg-bg lg-stage lg-app-shell px-4 py-10 relative overflow-hidden">
      {/* Top-right floating theme & language controls */}
      <div className="fixed top-4 right-4 z-20 lg-glass flex items-center gap-1 rounded-full px-1.5 py-1 shadow-sm">
        <HeaderLanguage />
        <ThemeToggle />
      </div>

      {/* Subtle ambient glow orbs behind the glass card */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[520px] rounded-full bg-gradient-to-tr from-[#1E66EE]/14 via-cyan-400/10 to-indigo-500/14 blur-3xl dark:from-[#1E66EE]/20 dark:via-cyan-400/14 dark:to-indigo-500/18" />
      </div>

      <div className="relative z-10 w-full max-w-[460px] lg-materialize">
        <div className="lg-glass-strong rounded-[28px] overflow-hidden shadow-[0_24px_64px_-16px_rgba(11,22,41,0.18)] dark:shadow-[0_28px_72px_-12px_rgba(2,6,23,0.78)]">
          {/* Header Zone */}
          <div className="px-7 pt-8 pb-6 sm:px-10 sm:pt-9 sm:pb-7 border-b border-border/70 bg-gradient-to-b from-white/40 to-transparent dark:from-white/[0.03] dark:to-transparent text-center">
            <div className="relative inline-flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-[28px] bg-gradient-to-tr from-[#1E66EE]/25 via-cyan-400/20 to-indigo-500/20 blur-xl opacity-80 dark:opacity-100"
              />
              <div className="relative size-28 sm:size-32 rounded-3xl overflow-hidden bg-white dark:bg-[#0b1020] ring-1 ring-black/10 dark:ring-white/15 shadow-lg">
                <img
                  src="/ihomerouter-terang-compressed.jpg"
                  alt="iHome - Router logo"
                  className="w-full h-full object-cover dark:hidden"
                />
                <img
                  src="/ihomerouter-gelap-compressed.jpg"
                  alt="iHome - Router logo"
                  className="w-full h-full object-cover hidden dark:block"
                />
              </div>
            </div>

            <div className="mt-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E66EE]/20 bg-[#1E66EE]/10 px-3 py-0.5 text-[11px] font-semibold tracking-wide text-[#1E66EE] dark:border-cyan-400/25 dark:bg-cyan-400/10 dark:text-cyan-300">
                <span className="size-1.5 rounded-full bg-[#1E66EE] dark:bg-cyan-400" />
                iHome - Router
              </span>
              <h1 className="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-text-main">
                Dashboard Access
              </h1>
              <p className="mt-1 text-sm text-text-muted">
                {samlAvailable
                  ? "Sign in with SAML 2.0 Single Sign-On"
                  : oidcAvailable
                  ? "Sign in with your OIDC provider to access the dashboard"
                  // OLD: : "Enter your password to access the dashboard"}
                  : "Enter your username and password to access the dashboard"}
              </p>
            </div>
          </div>

          {/* Form Zone */}
          <div className="px-7 py-7 sm:px-10 sm:py-8">
            {mustChange ? (
              <form onSubmit={handleSetNewPassword} className="flex flex-col gap-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5" aria-hidden="true">shield</span>
                  <span>Set a new password before accessing the dashboard remotely.</span>
                </div>
                <Input
                  label="New password"
                  icon="lock"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoFocus
                  error={error}
                />
                <Button
                  type="submit"
                  variant="primary"
                  iconRight={!loading ? "arrow_forward" : undefined}
                  className="w-full h-10 mt-1"
                  loading={loading}
                  disabled={!newPassword}
                >
                  Set password
                </Button>
              </form>
            ) : (
              <div className="flex flex-col gap-4">
                {samlAvailable && (
                  <Button
                    type="button"
                    variant={passwordAvailable ? "secondary" : "primary"}
                    icon="verified_user"
                    className="w-full h-10"
                    onClick={handleSamlLogin}
                  >
                    {samlLoginLabel}
                  </Button>
                )}

                {oidcAvailable && (
                  <Button
                    type="button"
                    variant={passwordAvailable ? "secondary" : "primary"}
                    icon="verified_user"
                    className="w-full h-10"
                    onClick={handleOidcLogin}
                  >
                    {oidcLoginLabel}
                  </Button>
                )}

                {ssoAvailable && passwordAvailable && (
                  <div className="relative flex items-center py-1">
                    <div className="flex-1 border-t border-border/70" />
                    <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-text-muted">or</span>
                    <div className="flex-1 border-t border-border/70" />
                  </div>
                )}

                {passwordAvailable ? (
                  <form onSubmit={handleLogin} className="flex flex-col gap-4">
                    {isSsoEnabled && !ssoAvailable && (
                      <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 text-center">
                        {activeSsoType === "saml" ? "SAML SSO" : "OIDC"} login is enabled, but configuration is incomplete. Password login is still available for recovery.
                      </p>
                    )}

                    {authMode === "both" && ssoAvailable && (
                      <p className="text-xs text-text-muted text-center">
                        Password and {activeSsoType === "saml" ? "SAML SSO" : "OIDC"} login are both enabled.
                      </p>
                    )}

                    {!pgAuthConfigured && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                        <span className="material-symbols-outlined text-[15px] shrink-0 mt-0.5" aria-hidden="true">warning</span>
                        <span>PostgreSQL authentication is not configured yet. Set <code className="font-mono">PG_AUTH_DATABASE</code>, <code className="font-mono">PG_AUTH_USER</code>, and <code className="font-mono">PG_AUTH_PASSWORD</code> in <code className="font-mono">.env</code>.</span>
                      </div>
                    )}

                    <Input
                      id={usernameInputId}
                      label="Username"
                      icon="person"
                      type="text"
                      autoComplete="username"
                      placeholder="Enter username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      autoFocus={!oidcAvailable}
                    />

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor={passwordInputId} className="text-sm font-medium text-text-main">
                        Password
                        <span className="text-red-500 ml-1">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-text-muted">
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>
                        </div>
                        <input
                          id={passwordInputId}
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="Enter password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          aria-required="true"
                          aria-invalid={error ? true : undefined}
                          aria-errormessage={error ? passwordErrorId : undefined}
                          className={`w-full py-2.5 pl-10 pr-10 text-[16px] sm:text-sm text-text-main rounded-[14px] lg-inset placeholder-text-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/40 focus:bg-white/60 dark:focus:bg-white/8 transition-all duration-200 ease-out ${
                            error ? "ring-1 ring-red-500 border-red-500/40 focus:ring-red-500/40" : ""
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          title={showPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 right-0 flex items-center pr-3 text-text-muted transition-colors hover:text-text-main"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            {showPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>

                      {error && (
                        <p id={passwordErrorId} role="alert" className="mt-1 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                          <span className="material-symbols-outlined text-[14px] shrink-0" aria-hidden="true">error</span>
                          <span>{error}</span>
                        </p>
                      )}

                      {retryAfter > 0 && (
                        <p role="status" className="mt-1 flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                          <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">schedule</span>
                          <span>
                            Locked. Retry in <span className="font-mono font-semibold">{retryAfter}s</span>.
                          </span>
                        </p>
                      )}

                      {resetHint && (
                        <p className="mt-1 rounded-xl lg-inset px-3 py-2 text-xs text-text-muted">
                          {/* OLD: Forgot password? Open iHome-Router CLI (command: 9router) on the host → Settings → Reset Password to Default. */}
                          {resetHint}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      iconRight={!loading && retryAfter <= 0 ? "arrow_forward" : undefined}
                      className="w-full h-10 mt-1"
                      loading={loading}
                      disabled={retryAfter > 0 || !username.trim() || !password}
                    >
                      {retryAfter > 0 ? `Wait ${retryAfter}s` : "Login"}
                    </Button>

                    {/* OLD: default password hint and security risk notice hidden
                    <p className="text-xs text-center text-text-muted mt-2">
                      Default password is <code className="bg-sidebar px-1 rounded">123456</code>
                    </p>
                    {hasPassword === false && (
                      <p className="text-xs text-center text-amber-700 dark:text-amber-400">
                        Security risk: no password set. You will be asked to set one when logging in remotely.
                      </p>
                    )}
                    */}
                  </form>
                ) : (
                  error && (
                    <p role="alert" className="flex items-center justify-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">error</span>
                      <span>{error}</span>
                    </p>
                  )
                )}
              </div>
            )}
          </div>

          {/* Subtle Security Footer */}
          <div className="px-7 py-3.5 sm:px-10 border-t border-border/60 bg-black/[0.015] dark:bg-white/[0.02] flex items-center justify-center gap-2 text-xs text-text-muted">
            <span className="material-symbols-outlined text-[15px] text-primary" aria-hidden="true">verified_user</span>
            <span>Local-first AI Router &amp; Gateway</span>
          </div>
        </div>
      </div>
    </div>
  );
}
