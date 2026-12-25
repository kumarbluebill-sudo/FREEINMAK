"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// One free MK Solutions login, shared with MK Smart QR (Supabase project "smart-qr").
// These are public browser keys; data is protected by Supabase's own rules.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://tuatjajmoapsdsaddtou.supabase.co";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1YXRqYWptb2Fwc2RzYWRkdG91Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4NjQzMjQsImV4cCI6MjExMzQ0MDMyNH0.xSH4QPZTuNyXdGYquJJS1abtKO4zEZsFsWfXWLfAJAg";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "mk-invoice-auth" },
    });
  }
  return client;
}

/** Checks that this page can reach the login server (a blocked request means the site's security rules stop it). */
export async function loginServerReachable(): Promise<boolean> {
  try {
    const r = await fetch(`${URL}/auth/v1/health`, { headers: { apikey: KEY }, cache: "no-store" });
    return r.ok;
  } catch {
    return false;
  }
}

/** Where sign-up confirmation and password reset links come back to. */
export const appUrl = () => `${window.location.origin}${window.location.pathname.startsWith("/free-invoice-maker") ? "/free-invoice-maker" : "/"}`;
