import type { Metadata } from "next";
import Link from "next/link";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, SectionHeader } from "@/components/ui";
import { VolunteerForm } from "@/components/forms";
import { ArrowRight, Heart, Globe } from "@/components/icons";

export async function generateMetadata({ params: pendingParams }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.getInvolved.title, description: dict.getInvolved.subtitle };
}

export default async function GetInvolvedPage({ params: pendingParams }: { params: Promise<{ locale: string }> }) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.getInvolved}</p>
          <h1 className="h1">{dict.getInvolved.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.getInvolved.subtitle}</p>
        </div>
      </header>

      <Section tone="cream">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { icon: Heart, title: dict.getInvolved.volunteerTitle, body: dict.getInvolved.volunteerBody, href: "#volunteer" },
            { icon: Globe, title: dict.getInvolved.partnerTitle, body: dict.getInvolved.partnerBody, href: "#partner" },
            { icon: ArrowRight, title: dict.getInvolved.fundraiseTitle, body: dict.getInvolved.fundraiseBody, href: `/${locale}/contact` },
          ].map((item) => (
            <div key={item.title} className="card flex flex-col p-6">
              <span className="mb-4 grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <item.icon />
              </span>
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              <Link href={item.href} className="mt-4 text-xs font-semibold text-brand-700 hover:underline">
                {dict.common.learnMore} →
              </Link>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="white" id="volunteer">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <SectionHeader eyebrow={dict.getInvolved.volunteerTitle} title={dict.getInvolved.volunteerFormTitle} body={dict.getInvolved.volunteerBody} />
            <p className="text-sm text-ink-muted">{dict.contact.hours}</p>
          </div>
          <div className="card p-6 sm:p-8">
            <VolunteerForm dict={dict} />
          </div>
        </div>
      </Section>

      <Section tone="sand" id="partner">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="h2">{dict.getInvolved.partnerTitle}</h2>
            <p className="lede mt-4">{dict.getInvolved.partnerBody}</p>
          </div>
          <Link href={`/${locale}/contact`} className="btn-primary">
            {dict.getInvolved.contactCta}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
      </Section>
    </>
  );
}
