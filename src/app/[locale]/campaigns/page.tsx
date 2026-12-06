import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState } from "@/components/ui";
import { CampaignCard } from "@/components/cards";
import { listPublicCampaigns } from "@/modules/campaigns/service";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.campaigns.title, description: dict.campaigns.subtitle };
}

export default async function CampaignsPage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const campaigns = listPublicCampaigns();
  const active = campaigns.filter((c) => c.status === "ACTIVE");
  const completed = campaigns.filter((c) => c.status !== "ACTIVE");

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.campaigns}</p>
          <h1 className="h1">{dict.campaigns.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.campaigns.subtitle}</p>
        </div>
      </header>
      <Section>
        {active.length === 0 ? (
          <EmptyState>{dict.campaigns.none}</EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {active.map((campaign, i) => (
              <Reveal key={campaign.id} delay={Math.min(i, 6) * 70}>
                <CampaignCard campaign={campaign} locale={locale} dict={dict} />
              </Reveal>
            ))}
          </div>
        )}

        {completed.length > 0 && (
          <div className="mt-16">
            <h2 className="h3 mb-6 text-ink">{dict.campaigns.closed}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {completed.map((campaign, i) => (
                <Reveal key={campaign.id} delay={Math.min(i, 6) * 70}>
                  <CampaignCard
                    campaign={campaign}
                    locale={locale}
                    dict={dict}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
