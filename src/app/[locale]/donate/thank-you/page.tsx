import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { LinkButton, Section } from "@/components/ui";
import { ThankYouStatus } from "@/components/thank-you-status";

export const dynamic = "force-dynamic";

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

  return (
    <Section tone="cream" className="py-20">
      <div className="mx-auto max-w-xl text-center">
        <span className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-700">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7" aria-hidden="true">
            <circle cx="12" cy="12" r="9" strokeLinecap="round" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="h2">{dict.donate.statusTitle}</h1>
        {!searchParams.id && <p className="lede mt-4">{dict.donate.pendingBody}</p>}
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
