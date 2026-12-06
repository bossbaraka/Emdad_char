import type { Metadata } from "next";
import { isLocale } from "@/lib/locales";
import { getDictionary } from "@/lib/i18n";
import { Section, EmptyState } from "@/components/ui";
import { ProgramCard } from "@/components/cards";
import { listPublishedPrograms } from "@/modules/programs/service";
import { Reveal } from "@/components/motion";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await pendingParams;
  const dict = getDictionary(isLocale(params.locale) ? params.locale : "ar");
  return { title: dict.programs.title, description: dict.programs.subtitle };
}

export default async function ProgramsPage({
  params: pendingParams,
}: {
  params: Promise<{ locale: string }>;
}) {
  const params = await pendingParams;
  const locale = isLocale(params.locale) ? params.locale : "ar";
  const dict = getDictionary(locale);
  const programs = listPublishedPrograms();

  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page py-14 sm:py-20">
          <p className="eyebrow mb-4">{dict.nav.programs}</p>
          <h1 className="h1">{dict.programs.title}</h1>
          <p className="lede mt-5 max-w-2xl">{dict.programs.subtitle}</p>
        </div>
      </header>
      <Section>
        {programs.length === 0 ? (
          <EmptyState>{dict.common.noResults}</EmptyState>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {programs.map((program, i) => (
              <Reveal key={program.id} delay={Math.min(i, 6) * 70}>
                <ProgramCard program={program} locale={locale} dict={dict} />
              </Reveal>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
