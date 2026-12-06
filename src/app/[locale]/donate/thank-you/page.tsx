import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Container, Breadcrumb } from "@/components/ui";
import { ThankYouStatus } from "@/components/thank-you-status";

export const dynamic = "force-dynamic";

/*
 * Donation confirmation.
 *
 * Deliberately quiet. A donor who has just paid does not need a celebration
 * page; they need to know three things — whether it worked, what happens next,
 * and how to reach a person if something is wrong. Anything else is stripped.
 */
export default async function ThankYouPage({
  params: pendingParams,
  searchParams: pendingSearchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string; id?: string }>;
}) {
  const params = await pendingParams;
  const searchParams = await pendingSearchParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const ar = locale === "ar";

  return (
    <>
      <div className="border-b border-rule bg-white">
        <Container className="pb-8 pt-8">
          <Breadcrumb
            items={[
              { href: `/${locale}`, label: dict.nav.home },
              { href: `/${locale}/donate`, label: dict.nav.donate },
              { label: dict.donate.statusTitle },
            ]}
          />
        </Container>
      </div>

      <section className="bg-white">
        <Container width="narrow" className="py-12 sm:py-16">
          <p className="kicker">{ar ? "حالة التبرع" : "Donation status"}</p>
          <h1 className="mt-4 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-ink sm:text-[2.15rem]">
            {dict.donate.statusTitle}
          </h1>
          <p className="mt-3 max-w-lg text-lede text-ink-soft">
            {searchParams.id ? dict.donate.pendingBody : dict.donate.successBody}
          </p>

          {searchParams.ref && (
            <div className="mt-8 border-y border-rule py-4">
              <p className="text-kicker font-semibold uppercase text-ink-muted">
                {ar ? "رقم المرجع" : "Reference"}
              </p>
              <p className="mt-1 font-mono text-small text-ink" dir="ltr">{searchParams.ref}</p>
            </div>
          )}

          {searchParams.id && (
            <div className="mt-8">
              <ThankYouStatus locale={locale} dict={dict} donationId={searchParams.id} />
            </div>
          )}

          <div className="mt-10 border-t border-rule pt-6">
            <h2 className="text-kicker font-semibold uppercase text-ink-muted">
              {ar ? "ما يحدث بعد ذلك" : "What happens next"}
            </h2>
            <ol className="mt-3 space-y-2 text-small text-ink-soft">
              <li className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span className="tabular text-[11px] text-clay-400">01</span>
                {ar
                  ? "يتحقق مزوّد الدفع من العملية ويرسل التأكيد."
                  : "The payment provider verifies the transaction and sends confirmation."}
              </li>
              <li className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span className="tabular text-[11px] text-clay-400">02</span>
                {ar
                  ? "يُرسَل إيصال إلى بريدك الإلكتروني بعد التأكيد."
                  : "A receipt is emailed to you once payment is confirmed."}
              </li>
              <li className="grid grid-cols-[1.5rem_1fr] gap-2">
                <span className="tabular text-[11px] text-clay-400">03</span>
                {ar
                  ? "يُضاف المبلغ إلى سجل المشروع أو الحملة في صفحة الشفافية."
                  : "The amount is added to the project or appeal record on the transparency page."}
              </li>
            </ol>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={`/${locale}/impact`} className="btn-primary">
              {ar ? "الأثر والمساءلة" : "Impact and accountability"}
            </Link>
            <Link href={`/${locale}`} className="btn-ghost">
              {dict.nav.home}
            </Link>
          </div>

          <p className="mt-8 text-[11px] leading-relaxed text-ink-muted">
            {ar
              ? "إن لم يصلك الإيصال خلال ٢٤ ساعة، أو إن كان هناك خطأ في العملية، "
              : "If no receipt arrives within 24 hours, or if something looks wrong, "}
            <Link href={`/${locale}/contact`} className="link">
              {ar ? "تواصل مع الفريق المالي" : "contact the finance team"}
            </Link>
            {ar ? " مع رقم المرجع أعلاه." : " with the reference above."}
          </p>
        </Container>
      </section>
    </>
  );
}
