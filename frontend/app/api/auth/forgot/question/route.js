import { NextResponse } from "next/server";
import { getUsers } from "@/lib/mongodb";

export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  if (!email) {
    return NextResponse.json({ error: "Enter your email." }, { status: 400 });
  }

  const users = await getUsers();
  const user = await users.findOne({ email: email.trim().toLowerCase() });

  if (!user || !user.securityQuestion) {
    return NextResponse.json(
      { error: "No account with a security question found for that email." },
      { status: 404 }
    );
  }

  return NextResponse.json({ question: user.securityQuestion });
}
