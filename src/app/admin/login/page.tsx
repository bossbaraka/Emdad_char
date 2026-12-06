import { redirect } from "next/navigation";
import { currentUser } from "@/modules/identity/guard";
import { LoginForm } from "./login-form";
import { LogoLockup } from "@/components/logo";

export const dynamic = "force-dynamic";

/** Demo credentials are surfaced only when someone has explicitly asked for a demo build. */
const showDemoHint = process.env.NODE_ENV !== "production" && process.env.SEED_DEMO === "1";

export default async function AdminLoginPage() {
  if (await currentUser()) redirect("/admin");

  return (
    <div className="grid min-h-screen place-items-center bg-brand-900 px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex items-center gap-4">
          <LogoLockup
            tone="white"
            size="md"
            wordmark={{ arabic: "إمداد الخير", latin: "Emdad Al-Khair" }}
            className="items-start text-start"
          />
          <div className="border-s border-white/15 ps-4">
            <p className="text-[12px] font-semibold text-white">Administration</p>
            <p className="text-[11px] text-brand-100/85">لوحة الإدارة</p>
          </div>
        </div>

        <div className="border border-white/15 bg-white/[0.04] p-6 backdrop-blur-[2px]">
          <h1 className="text-[15px] font-semibold text-white">Sign in</h1>
          <p className="mb-5 mt-1 text-[11px] leading-relaxed text-brand-100/85">
            Authorized staff only · للموظفين المصرح لهم فقط
            <br />
            Access is logged and audited.
          </p>
          <LoginForm errorLabel="Invalid email or password · بريد إلكتروني أو كلمة مرور غير صحيحة" />

          {showDemoHint && (
            <div className="mt-5 border-t border-white/15 pt-4">
              <p className="text-[10.5px] leading-relaxed text-brand-100/75">
                Demo build. Accounts use the reserved <span className="font-mono">.example</span> domain; the
                passwords are listed at the top of <span className="font-mono">db/seed.mjs</span>.
              </p>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-[10.5px] text-brand-100/75">
          Emdad Al-Khair · Gaza, Palestine
        </p>
      </div>
    </div>
  );
}
