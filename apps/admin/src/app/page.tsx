"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetch, setAdminToken } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@commucircle.local");
  const [password, setPassword] = useState("CommuAdmin!2026");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await adminFetch<{
        accessToken?: string;
        me: { role?: string };
      }>("/v1/auth/login", {
        method: "POST",
        body: { email, password, rememberMe: true },
      });
      if (session.me?.role !== "admin") {
        setAdminToken(null);
        setError("This account is not an admin.");
        setBusy(false);
        return;
      }
      if (session.accessToken) setAdminToken(session.accessToken);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <form
        onSubmit={(e) => void onSubmit(e)}
        style={{
          width: "100%",
          maxWidth: 400,
          background: "#fff",
          borderRadius: 20,
          padding: 28,
          boxShadow: "0 12px 40px rgba(0,0,0,0.08)",
        }}
      >
        <p style={{ margin: 0, fontSize: 12, letterSpacing: "0.14em", color: "#0F5C4C", fontWeight: 700 }}>
          COMMUCIRCLE ADMIN
        </p>
        <h1 style={{ margin: "10px 0 6px", fontSize: 28 }}>Sign in</h1>
        <p style={{ margin: "0 0 20px", color: "#666", fontSize: 14 }}>
          Review drivers before they go live.
        </p>
        <label style={{ display: "block", fontSize: 13, marginBottom: 6 }}>
          Email
        </label>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          required
          style={inputStyle}
        />
        <label style={{ display: "block", fontSize: 13, margin: "14px 0 6px" }}>
          Password
        </label>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          required
          style={inputStyle}
        />
        {error ? (
          <p style={{ color: "#b42318", fontSize: 13, marginTop: 12 }}>{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          style={{
            marginTop: 18,
            width: "100%",
            height: 48,
            border: 0,
            borderRadius: 999,
            background: "#0F5C4C",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {busy ? "Signing in…" : "Open admin"}
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 44,
  borderRadius: 12,
  border: "1px solid #ddd",
  padding: "0 12px",
  boxSizing: "border-box",
  fontSize: 15,
};
