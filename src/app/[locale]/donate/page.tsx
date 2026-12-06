import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, Pill } from "@/components/ui";
import { DonationForm } from "@/components/donation-form";
import { Shield, Check } from "@/components/icons";
import { listProjectsForSelect } from "@/modules/projects/service";
import { listCampaignsForSelect } from "@/modules/campaigns/service";
import { stripeConfigured } from "@/modules/payments/stripe";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.donate.title, description: dict.donate.subtitle, robots: { index: true } };
}

export default async function DonatePage({
  params: pendingParams,
  searchParams: pendingSearchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ project?: string; campaign?: string }>;
}) {
  const params = await pendingParams;
  const searchParams = await pendingSearchParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const projects = listProjectsForSelect();
  const campaigns = listCampaignsForSelect();
  const paymentsEnabled = stripeConfigured();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-16">
          <p className="eyebrow mb-4">{dict.nav.donate}</p>
          <h1 className="h1">{dict.donate.title}</h1>
          <p className="lede mt-4 max-w-2xl">{dict.donate.subtitle}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Pill tone={paymentsEnabled ? "success" : "warning"}>
              <span className={`me-1.5 inline-block h-1.5 w-1.5 rounded-full ${paymentsEnabled ? "bg-emerald-600" : "bg-amber-500"}`} />
              {paymentsEnabled ? "Stripe Checkout" : dict.donate.devModeTitle}
            </Pill>
            {paymentsEnabled && <Pill tone="brand">SSL encrypted</Pill>}
            {paymentsEnabled && <Pill tone="neutral">PCI-DSS via provider</Pill>}
          </div>
        </div>
      </header>

      <Section tone="cream">
        <DonationForm
          dict={dict}
          locale={locale}
          projects={projects}
          campaigns={campaigns}
          initialProjectId={searchParams.project}
          initialCampaignId={searchParams.campaign}
          paymentsEnabled={paymentsEnabled}
        />
      </Section>

      <Section tone="white" className="py-14">
        <div className="grid gap-8 lg:grid-cols-3">
          <div>
            <h2 className="h3 mb-3">{dict.donate.allocationTitle}</h2>
            <p className="text-sm leading-relaxed text-ink-soft">{dict.donate.allocationBody}</p>
          </div>
          <div className="space-y-3">
            {[dict.home.trust2Title, dict.home.trust1Title, dict.home.trust3Title].map((item) => (
              <p key={item} className="flex items-center gap-2 text-sm text-ink-soft">
                <Check className="h-4 w-4 shrink-0 text-brand-600" />
                {item}
              </p>
            ))}
            <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              {dict.donate.taxNote}
            </p>
          </div>
          {!paymentsEnabled && (
            <div className="rounded-xl2 border border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-semibold text-amber-900">{dict.donate.devModeTitle}</p>
              <p className="mt-2 text-xs leading-relaxed text-amber-800">{dict.donate.devModeBody}</p>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
