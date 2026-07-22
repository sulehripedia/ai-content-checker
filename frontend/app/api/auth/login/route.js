import { NextResponse } from "next/server";
import { getUsers } from "@/lib/mongodb";
import { verifyPassword, createSession } from "@/lib/auth";

export async function POST(req) {
  const { email, password } = await req.json().catch(() => ({}));

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const users = await getUsers();
  const user = await users.findOne({ email: email.trim().toLowerCase() });

  if (!user || !(await verifyPassword(password, user.password))) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await createSession(user);
  return NextResponse.json({ message: "Logged in", user: { name: user.name, email: user.email } });
}
