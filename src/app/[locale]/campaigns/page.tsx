import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState } from "@/components/ui";
import { CampaignCard } from "@/components/cards";
import { listPublicCampaigns } from "@/modules/campaigns/service";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.campaigns.title, description: dict.campaigns.subtitle };
}

export default function CampaignsPage({ params }: { params: { locale: string } }) {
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
            {active.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} locale={locale} dict={dict} />
            ))}
          </div>
        )}

        {completed.length > 0 && (
          <div className="mt-16">
            <h2 className="h3 mb-6 text-ink">{dict.campaigns.closed}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {completed.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} locale={locale} dict={dict} />
              ))}
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
