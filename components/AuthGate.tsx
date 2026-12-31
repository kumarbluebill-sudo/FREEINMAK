"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import MoreTools from "./MoreTools";
import { appUrl, loginServerReachable, supabase } from "@/lib/supabase.ts";

type Mode = "signup" | "login" | "forgot" | "reset";

export interface Account { id: string; email: string; name: string; business: string; phone: string }

const toAccount = (u: User): Account => ({
  id: u.id,
  email: u.email ?? "",
  name: String(u.user_metadata?.full_name ?? ""),
  business: String(u.user_metadata?.business_name ?? ""),
  phone: String(u.user_metadata?.phone ?? ""),
});

const friendly = (m: string) => {
  const s = m.toLowerCase();
  if (s.includes("invalid login")) return "Email or password is wrong. If you made your account in MK Smart QR, use that same password, or tap Forgot password.";
  if (s.includes("already registered") || s.includes("already been registered") || s.includes("already has an account")) return "This email already has an MK Solutions account (for example from MK Smart QR). Log in with that password, or tap Forgot password.";
  if (s.includes("email not confirmed")) return "Please open the confirmation link we emailed you, then log in.";
  if (s.includes("password should be")) return "Use a password of at least 6 characters.";
  if (s.includes("rate limit") || s.includes("too many")) return "Too many tries. Please wait a minute and try again.";
  if (s.includes("not authorized") || s.includes("sending") || s.includes("confirmation email")) return "We couldn't send the email just now. Please try again in a few minutes.";
  if (s.includes("fetch") || s.includes("network")) {
    return typeof navigator !== "undefined" && navigator.onLine === false
      ? "No internet connection. Check your network and try again."
      : "Could not reach the login server. Please refresh the page and try again.";
  }
  return m;
};

/** Sign-up is required before the invoice maker opens. One free MK Solutions account. */
export default function AuthGate({ children }: { children: (acc: Account, signOut: () => void) => ReactNode }) {
  const [state, setState] = useState<"checking" | "out" | "in">("checking");
  const [acc, setAcc] = useState<Account | null>(null);
  const [mode, setMode] = useState<Mode>("signup");

  useEffect(() => {
    const sb = supabase();
    let alive = true;
    sb.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (data.session?.user) { setAcc(toAccount(data.session.user)); setState("in"); }
      else { setState("out"); if (localStorage.getItem("mk-invoice-seen")) setMode("login"); }
    }).catch(() => alive && setState("out"));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") { setMode("reset"); setState("out"); return; }
      if (session?.user) { setAcc(toAccount(session.user)); setState("in"); }
      else if (event === "SIGNED_OUT") { setAcc(null); setState("out"); setMode("login"); }
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  const signOut = () => { supabase().auth.signOut().catch(() => {}); };

  if (state === "checking") return <div className="mk-app"><div className="authload" role="status">Opening MK Invoice Maker…</div></div>;
  if (state === "in" && acc && mode !== "reset") return <>{children(acc, signOut)}</>;
  return <AuthScreen mode={mode} setMode={setMode} />;
}

function AuthScreen({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  const [f, setF] = useState({ name: "", business: "", phone: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [show, setShow] = useState(false);
  const [server, setServer] = useState<"checking" | "ok" | "blocked">("checking");
  useEffect(() => { loginServerReachable().then((ok) => setServer(ok ? "ok" : "blocked")); }, []);
  const upd = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const go = (m: Mode) => { setMode(m); setErr(""); setInfo(""); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(""); setInfo(""); setBusy(true);
    const sb = supabase().auth;
    try {
      const email = f.email.trim().toLowerCase();
      if (mode === "signup") {
        if (!f.name.trim()) throw new Error("Please enter your name.");
        if (!/^[+\d][\d\s-]{7,}$/.test(f.phone.trim())) throw new Error("Please enter a valid mobile number.");
        const { data, error } = await sb.signUp({
          email, password: f.password,
          options: {
            emailRedirectTo: appUrl(),
            data: { full_name: f.name.trim(), business_name: f.business.trim(), phone: f.phone.trim(), signup_tool: "invoice-maker" },
          },
        });
        if (error) {
          if (/already/i.test(error.message)) setMode("login");
          throw error;
        }
        localStorage.setItem("mk-invoice-seen", "1");
        if (!data.session) {
          if (data.user && (data.user.identities?.length ?? 0) === 0) {
            setMode("login");
            throw new Error("already has an account");
          }
          setInfo(`We sent a confirmation link to ${email}. Open it, then log in here.`);
          setMode("login");
        }
      } else if (mode === "login") {
        const { error } = await sb.signInWithPassword({ email, password: f.password });
        if (error) throw error;
        localStorage.setItem("mk-invoice-seen", "1");
      } else if (mode === "forgot") {
        const { error } = await sb.resetPasswordForEmail(email, { redirectTo: appUrl() });
        if (error) throw error;
        setInfo(`If ${email} has an account, a reset link is on its way. Open it on this device.`);
      } else {
        const { error } = await sb.updateUser({ password: f.password });
        if (error) throw error;
        setInfo("Password changed. Opening your invoices…");
        window.setTimeout(() => window.location.reload(), 900);
      }
    } catch (e2) {
      setErr(friendly((e2 as Error).message || "Something went wrong. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const title = { signup: "Create your free account", login: "Welcome back", forgot: "Reset your password", reset: "Set a new password" }[mode];
  const cta = { signup: "Create free account", login: "Log in", forgot: "Send reset link", reset: "Save new password" }[mode];

  return (
    <div className="mk-app authpage">
      <header className="topbar">
        <div className="brand">
          <span className="mklogo" role="img" aria-label="MK Solutions logo" />
          <span className="brandtxt">MK Invoice Maker <small>Free tool by MK Solutions</small></span>
        </div>
        {(mode === "signup" || mode === "login") && (
          <div className="actions">
            <button type="button" className="ghost" onClick={() => go(mode === "signup" ? "login" : "signup")}>{mode === "signup" ? "Log in" : "Sign up free"}</button>
          </div>
        )}
      </header>
      <main className="auth">
        <div className="auth-in">
          <section className="auth-hero">
            <span className="free">100% free · no install</span>
            <h1>Professional GST invoices <span className="grad">in minutes</span></h1>
            <p className="sub">For travel agents, tour operators, hotels, resorts and any small business. Your logo, signature and UPI QR on every invoice.</p>
            <ul className="authfeat">
              <li><b>Professional GST invoice</b><span>Made for hotels, travel agents, cab operators and any business</span></li>
              <li><b>13 colour themes</b><span>Match your brand in one tap</span></li>
              <li><b>Signature from a photo</b><span>Paper removed automatically</span></li>
              <li><b>7 download formats</b><span>PDF, Word, image, Excel, WhatsApp, print</span></li>
            </ul>
            <a className="gallink herolink" href="/free-invoice-maker/designs">See sample invoices →</a>
            <MoreTools where="desk" />
          </section>
          <section className="authcard" aria-labelledby="auth-title">
            {(mode === "signup" || mode === "login") && (
              <div className="seg authseg" role="tablist">
                <button type="button" role="tab" aria-pressed={mode === "signup"} aria-selected={mode === "signup"} onClick={() => go("signup")}>Sign up</button>
                <button type="button" role="tab" aria-pressed={mode === "login"} aria-selected={mode === "login"} onClick={() => go("login")}>Log in</button>
              </div>
            )}
            <h2 id="auth-title">{title}</h2>
            {mode === "signup" && <p className="hint">One free MK Solutions account works for all our free tools.</p>}
            <form className="authform" onSubmit={submit}>
              {mode === "signup" && (
                <>
                  <label className="field"><span>Your name</span><input className="input" autoComplete="name" required value={f.name} onChange={upd("name")} /></label>
                  <label className="field"><span>Business name</span><input className="input" autoComplete="organization" value={f.business} onChange={upd("business")} /></label>
                  <label className="field"><span>Mobile number</span><input className="input" type="tel" inputMode="tel" autoComplete="tel" required value={f.phone} onChange={upd("phone")} placeholder="98765 43210" /></label>
                </>
              )}
              {mode !== "reset" && (
                <label className="field"><span>Email</span><input className="input" type="email" autoComplete="email" required value={f.email} onChange={upd("email")} /></label>
              )}
              {mode !== "forgot" && (
                <label className="field">
                  <span>{mode === "reset" ? "New password" : "Password"}</span>
                  <span className="pwrow">
                    <input className="input" type={show ? "text" : "password"} minLength={6} required autoComplete={mode === "login" ? "current-password" : "new-password"} value={f.password} onChange={upd("password")} />
                    <button type="button" className="ghost pwshow" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>
                  </span>
                </label>
              )}
              {server === "blocked" && !err && <p className="msg err" role="alert">This page could not reach the login server. Please refresh, or try again in a minute.</p>}
              <span className="sr-only" role="status">{server === "ok" ? "Login server connected" : server === "blocked" ? "Login server not reachable" : "Checking login server"}</span>
              {err && <p className="msg err" role="alert">{err}</p>}
              {info && <p className="msg ok" role="status">{info}</p>}
              <button type="submit" className="primary authbtn" disabled={busy}>{busy ? "Please wait…" : cta}</button>
            </form>
            <div className="authlinks">
              {mode === "login" && <button type="button" className="linklike" onClick={() => go("forgot")}>Forgot password?</button>}
              {(mode === "forgot" || mode === "reset") && <button type="button" className="linklike" onClick={() => go("login")}>Back to log in</button>}
            </div>
            <p className="fine">Your invoices stay in your own browser. We use your contact details only to support you with MK Solutions tools.</p>
          </section>
          <MoreTools where="mob" />
        </div>
      </main>
      <footer className="authfoot">
        <span>© MK Solutions</span>
        <a href="/free-invoice-maker/admin">Admin login</a>
      </footer>
    </div>
  );
}
