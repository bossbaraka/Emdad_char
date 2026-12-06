import { redirect } from "next/navigation";
import { currentUser } from "@/modules/identity/guard";

export const dynamic = "force-dynamic";

/** Every dashboard page authorises independently; this only short-circuits. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return <>{children}</>;
}
