import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { LinkButton, Section } from "@/components/ui";
import { ThankYouStatus } from "@/components/thank-you-status";

export const dynamic = "force-dynamic";

export default function ThankYouPage({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { ref?: string; id?: string };
}) {
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);

  return (
    <Section tone="cream" className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <span className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="h2">{dict.donate.successTitle}</h1>
        <p className="lede mt-4">{dict.donate.successBody}</p>
        {searchParams.ref && (
          <p className="mt-6 inline-block rounded-lg border border-line bg-white px-4 py-2 font-mono text-sm text-ink-soft">
            {searchParams.ref}
          </p>
        )}
        {searchParams.id && <ThankYouStatus locale={locale} dict={dict} donationId={searchParams.id} />}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <LinkButton href={`/${locale}`} variant="secondary">
            {dict.nav.home}
          </LinkButton>
          <LinkButton href={`/${locale}/impact`}>{dict.nav.impact}</LinkButton>
        </div>
      </div>
    </Section>
  );
}
