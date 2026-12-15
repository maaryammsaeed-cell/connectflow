import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { getSession } from "@/app/lib/auth";
import { jsonError, jsonOk } from "@/app/lib/api";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  await connectDB();
  const user = await User.findById(session.id).lean();

  if (!user) return jsonError("Not authenticated.", 401);

  return jsonOk({
    user: {
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    },
  });
}
