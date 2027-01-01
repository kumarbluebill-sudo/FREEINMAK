"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase.ts";
import { csvSafe } from "@/lib/invoiceText.ts";

/** One account as the admin page shows it. Name, business and phone come only when the database provides them. */
interface Row {
  email: string;
  name: string;
  business: string;
  phone: string;
  tool: string;
  created: string;
  lastLogin: string;
  confirmed: boolean;
}

const fmt = (d: string) => (d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const TOOL: Record<string, string> = { "invoice-maker": "Invoice Maker", "": "Smart QR / other" };

type Overview = {
  totals?: { users?: number };
  businesses?: { email?: string; name?: string; phone?: string; created_at?: string }[];
  users_without_business?: { email?: string; created_at?: string; confirmed?: boolean; last_sign_in?: string }[];
};

/** Loads accounts. Uses the invoice maker's own admin list when it exists, otherwise the shared MK admin overview. */
async function loadRows(): Promise<{ rows: Row[]; detailed: boolean } | { error: string }> {
  const sb = supabase();
  const own = await sb.rpc("fim_admin_signups");
  if (!own.error && Array.isArray(own.data)) {
    return {
      detailed: true,
      rows: (own.data as Record<string, unknown>[]).map((r) => ({
        email: String(r.email ?? ""), name: String(r.full_name ?? ""), business: String(r.business_name ?? ""), phone: String(r.phone ?? ""),
        tool: String(r.signup_tool ?? ""), created: String(r.created_at ?? ""), lastLogin: String(r.last_sign_in_at ?? ""), confirmed: !!r.confirmed,
      })),
    };
  }
  if (own.error && own.error.code === "42501") return { error: "not-admin" };
  const ov = await sb.rpc("admin_overview");
  if (ov.error) return { error: ov.error.code === "42501" || /not_admin/i.test(ov.error.message) ? "not-admin" : ov.error.message };
  const d = (ov.data ?? {}) as Overview;
  const rows: Row[] = [
    ...(d.users_without_business ?? []).map((u) => ({
      email: u.email ?? "", name: "", business: "", phone: "", tool: "", created: u.created_at ?? "", lastLogin: u.last_sign_in ?? "", confirmed: !!u.confirmed,
    })),
    ...(d.businesses ?? []).map((b) => ({
      email: b.email ?? "", name: "", business: b.name ?? "", phone: b.phone ?? "", tool: "smart-qr", created: b.created_at ?? "", lastLogin: "", confirmed: true,
    })),
  ];
  // one row per email
  const seen = new Map<string, Row>();
  for (const r of rows) {
    const prev = seen.get(r.email);
    seen.set(r.email, prev ? { ...prev, business: prev.business || r.business, phone: prev.phone || r.phone, lastLogin: prev.lastLogin || r.lastLogin } : r);
  }
  return { detailed: false, rows: [...seen.values()].sort((a, b) => b.created.localeCompare(a.created)) };
}

function csv(rows: Row[]) {
  const q = (s: string) => `"${csvSafe(s).replace(/"/g, '""')}"`;
  const head = ["Email", "Name", "Business", "Phone", "Signed up from", "Signed up", "Last login", "Email confirmed"];
  const body = rows.map((r) => [r.email, r.name, r.business, r.phone, TOOL[r.tool] ?? r.tool, r.created, r.lastLogin, r.confirmed ? "Yes" : "No"].map(q).join(","));
  return [head.map(q).join(","), ...body].join("\n");
}

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ready" | "not-admin" | "error">("idle");
  const [rows, setRows] = useState<Row[]>([]);
  const [detailed, setDetailed] = useState(false);
  const [q, setQ] = useState("");
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const load = async () => {
    setState("loading");
    const r = await loadRows();
    if ("error" in r) {
      if (r.error === "not-admin") setState("not-admin");
      else { setLoadErr(r.error); setState("error"); }
      return;
    }
    setRows(r.rows);
    setDetailed(r.detailed);
    setState("ready");
  };

  useEffect(() => {
    if (session) load();
    else setState("idle");
  }, [session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr(/invalid/i.test(error.message) ? "Email or password is not right." : error.message);
    setPassword("");
  };

  const signOut = async () => {
    await supabase().auth.signOut();
    setRows([]);
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => [r.email, r.name, r.business, r.phone].some((v) => v.toLowerCase().includes(s))) : rows;
  }, [rows, q]);

  const download = () => {
    const blob = new Blob([csv(shown)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mk-signups-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const invoiceCount = rows.filter((r) => r.tool === "invoice-maker").length;
  const week = rows.filter((r) => r.created && Date.now() - new Date(r.created).getTime() < 7 * 864e5).length;

  return (
    <div className="mk-app adminpage">
      <header className="topbar">
        <a className="brand" href="/free-invoice-maker">
          <span className="mklogo" role="img" aria-label="MK Solutions logo" />
          <span className="brandtxt">MK Invoice Maker <small>Admin</small></span>
        </a>
        {session && (
          <div className="actions">
            <span className="whoami">{session.user.email}</span>
            <button type="button" className="ghost" onClick={signOut}>Sign out</button>
          </div>
        )}
      </header>

      <main className="admin-in">
        {session === undefined && <p className="muted">Loading…</p>}

        {session === null && (
          <section className="card adminlogin">
            <h1>Admin login</h1>
            <p className="hint">For MK Solutions admins only. Customers log in on the main page.</p>
            <form className="authform" onSubmit={login}>
              <label className="field"><span>Email</span><input id="admin-email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <label className="field"><span>Password</span><input id="admin-password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              {err && <p className="msg err" role="alert">{err}</p>}
              <button type="submit" className="primary authbtn" disabled={busy}>{busy ? "Please wait…" : "Log in"}</button>
            </form>
            <a className="gallink" href="/free-invoice-maker">← Back to the invoice maker</a>
          </section>
        )}

        {session && state === "loading" && <p className="muted">Loading accounts…</p>}

        {session && state === "not-admin" && (
          <section className="card adminlogin">
            <h1>Not an admin account</h1>
            <p className="hint">{session.user.email} doesn’t have admin access. Sign out and log in with the admin email.</p>
            <button type="button" className="primary" onClick={signOut}>Sign out</button>
          </section>
        )}

        {session && state === "error" && (
          <section className="card adminlogin">
            <h1>Couldn’t load accounts</h1>
            <p className="hint">{loadErr}</p>
            <button type="button" className="primary" onClick={load}>Try again</button>
          </section>
        )}

        {session && state === "ready" && (
          <>
            <h1 className="admin-h1">Sign-ups</h1>
            <div className="admin-stats">
              <div><b>{rows.length}</b><span>All MK accounts</span></div>
              {detailed && <div><b>{invoiceCount}</b><span>Signed up from Invoice Maker</span></div>}
              <div><b>{week}</b><span>New in the last 7 days</span></div>
            </div>
            <div className="admin-tools">
              <input id="admin-search" className="input" type="search" placeholder="Search email, name, business or phone" value={q} onChange={(e) => setQ(e.target.value)} />
              <button type="button" className="ghost" onClick={load}>Refresh</button>
              <button type="button" className="primary" onClick={download} disabled={!shown.length}>Download CSV</button>
            </div>
            {!detailed && <p className="hint">Names and phone numbers will show here once the invoice maker’s admin list is switched on in the database.</p>}
            <div className="admin-table">
              <table>
                <thead>
                  <tr><th>Email</th><th>Name</th><th>Business</th><th>Phone</th><th>Signed up</th><th>Last login</th><th>From</th></tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.email}>
                      <td>{r.email}{!r.confirmed && <span className="pill warn">not confirmed</span>}</td>
                      <td>{r.name || "—"}</td>
                      <td>{r.business || "—"}</td>
                      <td>{r.phone || "—"}</td>
                      <td>{fmt(r.created)}</td>
                      <td>{fmt(r.lastLogin)}</td>
                      <td>{TOOL[r.tool] ?? (r.tool === "smart-qr" ? "Smart QR" : r.tool)}</td>
                    </tr>
                  ))}
                  {!shown.length && <tr><td colSpan={7} className="muted">No accounts match.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
