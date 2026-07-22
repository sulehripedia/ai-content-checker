import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getScans } from "@/lib/mongodb";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const scans = await getScans();
  const rows = await scans
    .find({ userId: session.uid })
    .project({ sentences: 0, text: 0 })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  return NextResponse.json(
    rows.map((r) => ({
      id: r._id.toString(),
      source: r.source,
      filename: r.filename,
      aiScore: r.aiScore,
      humanScore: r.humanScore,
      verdict: r.verdict,
      wordCount: r.wordCount,
      createdAt: r.createdAt,
    }))
  );
}
