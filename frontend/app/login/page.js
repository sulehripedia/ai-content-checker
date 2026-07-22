"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error || "Login failed.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="container narrow" style={{ paddingTop: 72 }}>
      <div className="reveal d1" style={{ textAlign: "center", marginBottom: 26 }}>
        <div className="wordmark" style={{ fontSize: 40 }}>Proof<em>.</em></div>
        <div className="kicker" style={{ marginTop: 8 }}>A red-pen for the machine age</div>
      </div>

      <div className="card reveal d2">
        <span className="eyebrow">Return to your desk</span>
        <h1>Welcome<br /><em>back.</em></h1>
        <form onSubmit={onSubmit}>
          <label>Email address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <div className="error">{error}</div>}
          <div style={{ height: 24 }} />
          <button className="btn" disabled={loading}>
            {loading ? "Unlocking…" : "Enter"}
          </button>
        </form>
        <p className="small muted" style={{ marginTop: 20, textAlign: "center" }}>
          <Link href="/forgot">Forgot your password?</Link>
        </p>
        <p className="small muted" style={{ marginTop: 8, textAlign: "center" }}>
          No credentials yet? <Link href="/signup">Set up your desk</Link>
        </p>
      </div>
    </div>
  );
}
