import { NextResponse } from "next/server";
import { getUsers } from "@/lib/mongodb";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(req) {
  const { email, answer, newPassword } = await req.json().catch(() => ({}));

  if (!email || !answer || !newPassword) {
    return NextResponse.json(
      { error: "Email, answer, and a new password are required." },
      { status: 400 }
    );
  }
  if (newPassword.length < 6) {
    return NextResponse.json(
      { error: "New password must be at least 6 characters." },
      { status: 400 }
    );
  }

  const users = await getUsers();
  const user = await users.findOne({ email: email.trim().toLowerCase() });

  if (!user || !user.securityAnswer) {
    return NextResponse.json({ error: "No account found for that email." }, { status: 404 });
  }

  const ok = await verifyPassword(answer.trim().toLowerCase(), user.securityAnswer);
  if (!ok) {
    return NextResponse.json({ error: "That answer doesn't match our records." }, { status: 401 });
  }

  await users.updateOne(
    { _id: user._id },
    { $set: { password: await hashPassword(newPassword) } }
  );

  return NextResponse.json({ message: "Password updated. You can log in now." });
}
