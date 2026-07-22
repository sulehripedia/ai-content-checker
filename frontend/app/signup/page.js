"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SECURITY_QUESTIONS } from "@/lib/securityQuestions";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, securityQuestion, securityAnswer }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error || "Sign up failed.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="container narrow" style={{ paddingTop: 60 }}>
      <div className="reveal d1" style={{ textAlign: "center", marginBottom: 26 }}>
        <div className="wordmark" style={{ fontSize: 40 }}>Proof<em>.</em></div>
        <div className="kicker" style={{ marginTop: 8 }}>A red-pen for the machine age</div>
      </div>

      <div className="card reveal d2">
        <span className="eyebrow">New contributor</span>
        <h1>Set up<br />your <em>desk.</em></h1>
        <form onSubmit={onSubmit}>
          <label>Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
          <label>Email address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password (6+ characters)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          <label>Security question</label>
          <select value={securityQuestion} onChange={(e) => setSecurityQuestion(e.target.value)}>
            {SECURITY_QUESTIONS.map((q) => (
              <option key={q} value={q}>{q}</option>
            ))}
          </select>
          <label>Your answer</label>
          <input value={securityAnswer} onChange={(e) => setSecurityAnswer(e.target.value)} required
            placeholder="Used to recover your account" />
          {error && <div className="error">{error}</div>}
          <div style={{ height: 24 }} />
          <button className="btn" disabled={loading}>
            {loading ? "Preparing…" : "Begin"}
          </button>
        </form>
        <p className="small muted" style={{ marginTop: 20, textAlign: "center" }}>
          Already have a desk? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
