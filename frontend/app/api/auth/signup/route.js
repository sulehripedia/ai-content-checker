import { NextResponse } from "next/server";
import { getUsers } from "@/lib/mongodb";
import { hashPassword, createSession } from "@/lib/auth";
import { SECURITY_QUESTIONS } from "@/lib/securityQuestions";

export async function POST(req) {
  const { name, email, password, securityQuestion, securityAnswer } =
    await req.json().catch(() => ({}));

  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "Name, email, and password are required." },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }
  if (!securityQuestion || !SECURITY_QUESTIONS.includes(securityQuestion)) {
    return NextResponse.json({ error: "Please choose a security question." }, { status: 400 });
  }
  if (!securityAnswer || !securityAnswer.trim()) {
    return NextResponse.json({ error: "Please answer your security question." }, { status: 400 });
  }

  const users = await getUsers();
  const normEmail = email.trim().toLowerCase();

  const existing = await users.findOne({ email: normEmail });
  if (existing) {
    return NextResponse.json(
      { error: "An account with that email already exists." },
      { status: 409 }
    );
  }

  const result = await users.insertOne({
    name: name.trim(),
    email: normEmail,
    password: await hashPassword(password),
    securityQuestion,
    securityAnswer: await hashPassword(securityAnswer.trim().toLowerCase()),
    createdAt: new Date(),
  });

  await createSession({ _id: result.insertedId, name: name.trim(), email: normEmail });
  return NextResponse.json({ message: "Account created", user: { name, email: normEmail } });
}
