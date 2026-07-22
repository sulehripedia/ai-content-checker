import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getScans } from "@/lib/mongodb";

export default async function HistoryPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const scans = await getScans();
  const rows = await scans
    .find({ userId: session.uid })
    .project({ sentences: 0, text: 0 })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  return (
    <>
      <div className="masthead">
        <div>
          <div className="wordmark">Proof<em>.</em></div>
          <div className="kicker" style={{ marginTop: 4 }}>The ledger</div>
        </div>
        <Link className="btn ghost" href="/dashboard">Back to the desk</Link>
      </div>

      <div className="container">
        <div className="card reveal d1">
          <span className="eyebrow">Everything you have examined</span>
          <h1>The <em>ledger.</em></h1>
          <p className="lead" style={{ marginTop: 6 }}>
            Your last {rows.length} examination{rows.length === 1 ? "" : "s"}, most recent first.
          </p>

          {rows.length === 0 ? (
            <p className="muted" style={{ marginTop: 22 }}>
              Nothing on record yet. <Link href="/dashboard">Examine your first passage →</Link>
            </p>
          ) : (
            <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date examined</th>
                  <th>Source</th>
                  <th>Words</th>
                  <th>Machine</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id.toString()}>
                    <td className="mono">{new Date(r.createdAt).toLocaleString()}</td>
                    <td>{r.source === "upload" ? (r.filename || "file") : "pasted passage"}</td>
                    <td className="mono">{r.wordCount}</td>
                    <td className="mono" style={{ color: "var(--red-deep)", fontWeight: 700 }}>{r.aiScore}%</td>
                    <td>{r.verdict}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
