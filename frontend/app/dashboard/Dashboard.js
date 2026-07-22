"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ResultView from "@/components/ResultView";

export default function Dashboard({ user }) {
  const router = useRouter();
  const [mode, setMode] = useState("paste");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function analyze() {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      let res;
      if (mode === "upload") {
        if (!file) {
          setError("Choose a document first.");
          setLoading(false);
          return;
        }
        const fd = new FormData();
        fd.append("file", file);
        res = await fetch("/api/detect", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/detect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setResult(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const firstName = (user.name || "").split(" ")[0];

  return (
    <>
      <div className="masthead">
        <div>
          <div className="wordmark">Proof<em>.</em></div>
          <div className="kicker" style={{ marginTop: 4 }}>AI content analysis</div>
        </div>
        <div className="row">
          <Link className="btn ghost" href="/history">The ledger</Link>
          <span className="kicker">{firstName}</span>
          <button className="btn ghost" onClick={logout}>Leave</button>
        </div>
      </div>

      <div className="container">
        <div className="card reveal d1">
          <span className="eyebrow">Submit for examination</span>
          <h1>Every machine<br />leaves <em>fingerprints.</em></h1>
          <p className="lead" style={{ marginTop: 8 }}>
            Paste a passage or hand over a document. We read it the way GPT-2 would,
            measure how predictable it is, and mark the sentences that read like a machine.
          </p>

          <div className="tabs" style={{ marginTop: 26 }}>
            <div className={`tab ${mode === "paste" ? "active" : ""}`} onClick={() => setMode("paste")}>
              Paste passage
            </div>
            <div className={`tab ${mode === "upload" ? "active" : ""}`} onClick={() => setMode("upload")}>
              Hand over a file
            </div>
          </div>

          {mode === "paste" ? (
            <>
              <textarea
                placeholder="Set at least twenty words on the page…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="kicker" style={{ marginTop: 8 }}>{wordCount} words on the page</div>
            </>
          ) : (
            <>
              <label>Accepted: .txt · .pdf · .docx</label>
              <input
                type="file"
                accept=".txt,.md,.pdf,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file && <div className="kicker" style={{ marginTop: 8 }}>{file.name}</div>}
            </>
          )}

          {error && <div className="error">{error}</div>}

          <div style={{ height: 26 }} />
          <button className="btn" onClick={analyze} disabled={loading}>
            {loading ? "Examining the evidence…" : "Examine the passage"}
          </button>
        </div>

        {result && (
          <div className="card reveal" style={{ marginTop: 24 }}>
            <ResultView result={result} />
          </div>
        )}
      </div>
    </>
  );
}
