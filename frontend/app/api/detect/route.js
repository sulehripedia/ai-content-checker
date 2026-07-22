import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getScans } from "@/lib/mongodb";
import { extractText } from "@/lib/extract";

const ML_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

export async function POST(req) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let text = "";
  let source = "paste";
  let filename = null;

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }
    filename = file.name;
    source = "upload";
    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      text = await extractText(buffer, file.name);
    } catch (e) {
      return NextResponse.json({ error: `Could not read file: ${e.message}` }, { status: 400 });
    }
  } else {
    const body = await req.json().catch(() => ({}));
    text = body.text || "";
  }

  text = text.trim();
  if (text.split(/\s+/).filter(Boolean).length < 20) {
    return NextResponse.json(
      { error: "Please provide at least 20 words for a reliable result." },
      { status: 400 }
    );
  }

  let result;
  try {
    const res = await fetch(`${ML_URL}/detect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`ML service returned ${res.status}`);
    result = await res.json();
  } catch (e) {
    return NextResponse.json(
      { error: `Detection service unavailable: ${e.message}` },
      { status: 502 }
    );
  }

  const scans = await getScans();
  const doc = {
    userId: session.uid,
    source,
    filename,
    text,
    aiScore: result.ai_score,
    humanScore: result.human_score,
    verdict: result.verdict,
    method: result.method,
    classifierScore: result.classifier_score,
    perplexity: result.perplexity,
    burstiness: result.burstiness,
    wordCount: result.word_count,
    sentences: result.sentences,
    createdAt: new Date(),
  };
  const { insertedId } = await scans.insertOne(doc);

  return NextResponse.json({ id: insertedId, ...result });
}
