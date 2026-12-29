import { createClient } from "npm:@supabase/supabase-js@2.94.1";

const site = "https://studyhub-pororo.vercel.app";
const usernamePattern = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const userIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const usernameSuffix = "@accounts.studyhub-pororo.vercel.app";
const roles = new Set(["admin", "editor", "moderator", "member"]);
const authOptions = { persistSession: false, autoRefreshToken: false };

function temporaryPassword() {
  const random = crypto.getRandomValues(new Uint8Array(18));
  return "Pq9!" + btoa(String.fromCharCode(...random)).replaceAll("+", "-").replaceAll("/", "_");
}

function cors(origin: string | null) {
  const allowed = origin === site || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::[0-9]+)?$/.test(origin ?? "");
  return {
    ...(allowed ? { "Access-Control-Allow-Origin": origin! } : {}),
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  const headers = cors(origin);
  const json = (data: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });
  const fail = (error: string, status = 400) => json({ error }, status);
  if (origin && !("Access-Control-Allow-Origin" in headers)) return fail("PORORO_FORBIDDEN", 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return fail("PORORO_METHOD", 405);
  const jwt = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!jwt) return fail("PORORO_FORBIDDEN", 401);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !serviceKey || !anonKey) return fail("PORORO_ACCOUNTS_UNAVAILABLE", 503);
  const server = createClient(url, serviceKey, { auth: authOptions });
  const caller = createClient(url, anonKey, {
    auth: authOptions,
    global: { headers: { Authorization: "Bearer " + jwt } },
  });
  try {
    const { data: callerAuth, error: loginError } = await caller.auth.getUser(jwt);
    const user = callerAuth.user;
    if (loginError || !user) return fail("PORORO_FORBIDDEN", 401);
    const { data: account, error: statusError } = await caller.rpc("pororo_account_status");
    if (statusError || !account) return fail("PORORO_ACCOUNTS_UNAVAILABLE", 503);
    const inputText = await request.text();
    if (inputText.length > 1800) return fail("PORORO_INVALID_ACCOUNT");
    let input;
    try { input = JSON.parse(inputText); } catch { return fail("PORORO_INVALID_ACCOUNT"); }
    if (!input || typeof input !== "object" || Array.isArray(input)) return fail("PORORO_INVALID_ACCOUNT");
    const action = input.action;
    const record = async (target: string, actionName: string) => {
      const { error } = await server.rpc("pororo_log_account_action", {
        actor_id: user.id,
        target_id: target,
        action_name: actionName,
      });
      return !error;
    };
    const freshMetadata = (temporary: boolean) => ({
      pororo_session_version: crypto.randomUUID(),
      pororo_password_temporary: temporary,
    });

    if (action === "change_password") {
      if (!["active", "temporary"].includes(account.mode) || !user.email) return fail("PORORO_FORBIDDEN", 403);
      const current = input.current;
      const password = input.password;
      if (typeof current !== "string" || !current || current.length > 200 ||
        typeof password !== "string" || Array.from(password).length < 12 ||
        new TextEncoder().encode(password).length > 72 || password === current) {
        return fail("PORORO_PASSWORD_RULES");
      }
      const proof = createClient(url, anonKey, { auth: authOptions });
      const { data: login, error } = await proof.auth.signInWithPassword({ email: user.email, password: current });
      if (error || login.user?.id !== user.id || !login.session) {
        return fail(error?.status === 429 ? "PORORO_TRY_LATER" : "PORORO_CURRENT_PASSWORD", error?.status === 429 ? 429 : 400);
      }
      let changed = false;
      try {
        const state = await caller.rpc("pororo_account_status");
        if (state.error || !["active", "temporary"].includes(state.data?.mode)) return fail("PORORO_FORBIDDEN", 403);
        const { error: changeError } = await server.auth.admin.updateUserById(user.id, {
          password,
          app_metadata: freshMetadata(false),
        });
        if (changeError) return fail("PORORO_PASSWORD_REJECTED");
        changed = true;
        return json({ ok: true, audited: await record(user.id, "change_password") });
      } finally {
        await server.auth.admin.signOut(login.session.access_token, changed ? "global" : "local").catch(() => {});
      }
    }

    if (account.mode !== "active" || account.role !== "admin") return fail("PORORO_FORBIDDEN", 403);
    if (action === "create") {
      const username = typeof input.username === "string" ? input.username.trim().toLowerCase() : "";
      if (!usernamePattern.test(username) || !roles.has(input.role)) return fail("PORORO_INVALID_ACCOUNT");
      const password = temporaryPassword();
      const { data, error } = await server.auth.admin.createUser({
        email: username + usernameSuffix,
        email_confirm: true,
        password,
        app_metadata: freshMetadata(true),
      });
      const created = data?.user;
      if (error || !created) {
        if (["email_exists", "user_already_exists"].includes(error?.code ?? "")) return fail("PORORO_USERNAME_EXISTS", 409);
        return fail("PORORO_ACCOUNTS_UNAVAILABLE", 503);
      }
      if (input.role !== "member") {
        const assignment = await caller.rpc("pororo_set_role", { target_user: created.id, next_role: input.role });
        if (assignment.error) {
          const removal = await server.auth.admin.deleteUser(created.id);
          if (removal.error) {
            return json({ id: created.id, username, temporaryPassword: password, audited: await record(created.id, action),
              roleAssigned: false });
          }
          return fail("PORORO_ROLE_ASSIGNMENT", 409);
        }
      }
      return json({ id: created.id, username, temporaryPassword: password, audited: await record(created.id, action) });
    }

    if (!["reset", "lock", "unlock"].includes(action) || !userIdPattern.test(input.target || "")) {
      return fail("PORORO_INVALID_ACCOUNT");
    }
    const { data: target, error: targetError } = await caller.rpc("pororo_account_target", { target: input.target });
    if (targetError || !target) return fail("PORORO_PROTECTED_ACCOUNT", 403);
    if (action === "reset" && target.locked) return fail("PORORO_TARGET_LOCKED", 409);
    if ((action === "lock" && target.locked) || (action === "unlock" && !target.locked)) {
      return fail("PORORO_ACCOUNT_CHANGED", 409);
    }
    const password = action === "reset" ? temporaryPassword() : undefined;
    const changes = password
      ? { password, app_metadata: freshMetadata(true) }
      : { ban_duration: action === "lock" ? "876000h" : "none",
          app_metadata: freshMetadata(target.temporary === true) };
    const { error } = await server.auth.admin.updateUserById(input.target, changes);
    if (error) return fail("PORORO_ACCOUNTS_UNAVAILABLE", 503);
    const audited = await record(input.target, action);
    return json({ id: input.target, username: target.username, temporaryPassword: password, audited });
  } catch {
    return fail("PORORO_ACCOUNTS_UNAVAILABLE", 503);
  }
});
