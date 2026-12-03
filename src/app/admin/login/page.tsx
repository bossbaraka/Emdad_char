import { redirect } from "next/navigation";
import { currentUser } from "@/modules/identity/guard";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  if (currentUser()) redirect("/admin");

  return (
    <div className="grid min-h-screen place-items-center bg-brand-900 px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-lg font-bold text-white">إ</span>
          <div>
            <p className="text-sm font-bold text-white">Emdad · إمداد</p>
            <p className="text-xs text-brand-100/70">Administration · لوحة الإدارة</p>
          </div>
        </div>
        <div className="rounded-xl2 bg-white p-6 shadow-2xl">
          <h1 className="text-lg font-semibold text-ink">Sign in · تسجيل الدخول</h1>
          <p className="mt-1 mb-5 text-xs text-ink-muted">
            Authorized staff only. Access is logged and audited.
          </p>
          <LoginForm errorLabel="Invalid email or password · بريد إلكتروني أو كلمة مرور غير صحيحة" />
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[11px] leading-relaxed text-ink-muted">
              Demo accounts: admin@emdad.org / Admin123! · finance@emdad.org / Finance123! ·
              projects@emdad.org / Project123! · editor@emdad.org / Editor123!
            </p>
          </div>
        </div>
        <p className="mt-6 text-center text-[11px] text-brand-100/50">
          Emdad Charitable Foundation · Gaza, Palestine
        </p>
      </div>
    </div>
  );
}
