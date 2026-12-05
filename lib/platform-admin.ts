import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export function isPlatformAdmin(email?: string | null) {
  const admins = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(email && admins.includes(email.toLowerCase()));
}

export async function requirePlatformAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/login");
  if (!isPlatformAdmin(session.user.email)) redirect("/dashboard");
  return session;
}
