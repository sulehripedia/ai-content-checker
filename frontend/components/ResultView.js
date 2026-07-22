"use client";

function sentenceStyle(aiProb) {
  if (aiProb >= 0.5) {
    const a = 0.12 + (aiProb - 0.5) * 0.7;
    return { background: `rgba(178, 58, 28, ${a.toFixed(2)})` };
  }
  const a = 0.06 + (0.5 - aiProb) * 0.5;
  return { background: `rgba(44, 106, 95, ${a.toFixed(2)})` };
}

function tone(aiScore) {
  if (aiScore >= 55) return "var(--red)";
  if (aiScore >= 45) return "var(--gold)";
  return "var(--sea)";
}

export default function ResultView({ result }) {
  const ai = result.ai_score;
  const col = tone(ai);

  return (
    <div>
      <span className="eyebrow">The verdict</span>

      <div className="assay">
        <div className="seal" style={{ "--pct": ai }}>
          <div className="inner">
            <span className="num">{ai}%</span>
            <span className="lbl">machine</span>
          </div>
        </div>

        <div>
          <span className="stamp" style={{ color: col }}>{result.verdict}</span>
          <div className="ledger">
            {result.classifier_score >= 0 && (
              <div>
                <b style={{ color: "var(--red-deep)" }}>{result.classifier_score}%</b>
                <span>Trained model</span>
              </div>
            )}
            <div>
              <b>{result.perplexity}</b>
              <span>Perplexity</span>
            </div>
            <div>
              <b>{result.burstiness}</b>
              <span>Burstiness</span>
            </div>
            <div>
              <b>{result.word_count}</b>
              <span>Words read</span>
            </div>
          </div>
          {result.method && (
            <div className="method-note">Verdict from: {result.method}</div>
          )}
        </div>
      </div>

      <div style={{ height: 30 }} />
      <span className="eyebrow">Marked-up manuscript</span>
      <div className="legend">
        <span><i style={{ background: "rgba(178,58,28,0.42)" }} />Reads as machine</span>
        <span><i style={{ background: "rgba(193,133,42,0.28)" }} />Undecided</span>
        <span><i style={{ background: "rgba(44,106,95,0.30)" }} />Reads as human</span>
      </div>

      <p className="manuscript">
        {result.sentences.map((s, i) => (
          <span
            key={i}
            className={`sent ${s.ai_prob >= 0.6 ? "flag" : ""}`}
            style={sentenceStyle(s.ai_prob)}
            title={`machine ${Math.round(s.ai_prob * 100)}%  ·  perplexity ${s.perplexity}`}
          >
            {s.text}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
