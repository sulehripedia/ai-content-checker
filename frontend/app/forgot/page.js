"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ForgotPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function findQuestion(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/forgot/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error || "Could not find that account.");
    setQuestion(data.question);
    setStep(2);
  }

  async function resetPassword(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/forgot/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, answer, newPassword }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error || "Reset failed.");
    setStep(3);
  }

  return (
    <div className="container narrow" style={{ paddingTop: 66 }}>
      <div className="reveal d1" style={{ textAlign: "center", marginBottom: 26 }}>
        <div className="wordmark" style={{ fontSize: 40 }}>Proof<em>.</em></div>
        <div className="kicker" style={{ marginTop: 8 }}>Account recovery</div>
      </div>

      <div className="card reveal d2">
        {step === 1 && (
          <>
            <span className="eyebrow">Step one of two</span>
            <h1>Lost your<br /><em>key?</em></h1>
            <p className="lead small" style={{ marginTop: 6 }}>
              Enter your email and we'll show your security question.
            </p>
            <form onSubmit={findQuestion}>
              <label>Email address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {error && <div className="error">{error}</div>}
              <div style={{ height: 22 }} />
              <button className="btn" disabled={loading}>
                {loading ? "Looking…" : "Continue"}
              </button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <span className="eyebrow">Step two of two</span>
            <h1>Prove it's<br /><em>you.</em></h1>
            <form onSubmit={resetPassword}>
              <label>{question}</label>
              <input value={answer} onChange={(e) => setAnswer(e.target.value)} required autoFocus />
              <label>New password (6+ characters)</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
              {error && <div className="error">{error}</div>}
              <div style={{ height: 22 }} />
              <button className="btn" disabled={loading}>
                {loading ? "Resetting…" : "Reset password"}
              </button>
            </form>
          </>
        )}

        {step === 3 && (
          <>
            <span className="eyebrow">All set</span>
            <h1>Back in.</h1>
            <p className="lead small" style={{ marginTop: 6 }}>
              Your password has been updated.
            </p>
            <div style={{ height: 22 }} />
            <button className="btn" onClick={() => router.push("/login")}>Go to login</button>
          </>
        )}

        <p className="small muted" style={{ marginTop: 20, textAlign: "center" }}>
          Remembered it? <Link href="/login">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
