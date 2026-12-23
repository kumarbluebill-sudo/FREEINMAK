"use client";
import App from "@/components/App";
import AuthGate from "@/components/AuthGate";

export default function Page() {
  return <AuthGate>{(account, signOut) => <App account={account} onSignOut={signOut} />}</AuthGate>;
}
