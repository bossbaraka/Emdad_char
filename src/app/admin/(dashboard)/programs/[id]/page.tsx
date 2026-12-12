import { notFound } from "next/navigation";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { ProgramForm } from "../program-form";
import { getProgramById } from "@/modules/programs/service";
import { listSectors } from "@/modules/organization/service";

export const dynamic = "force-dynamic";

export default async function EditProgramPage({ params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  const user = await requireUser();
  if (!can(user, "programs.manage")) return <Denied />;
  const program = await getProgramById(params.id);
  if (!program) notFound();

  const sectors = await listSectors();

  return (
    <AdminShell user={user} current="/admin/programs" title={program.title_en} subtitle={`${program.status.toLowerCase()} · ${program.published ? "published" : "not public"}`}>
      <ProgramForm
        canPublish={can(user, "projects.publish")}
        sectors={sectors.map((s) => ({ id: s.id, name_en: s.name_en }))}
        initial={{
          id: program.id,
          titleEn: program.title_en,
          titleAr: program.title_ar,
          descEn: program.desc_en,
          descAr: program.desc_ar,
          objectivesEn: program.objectives_en,
          objectivesAr: program.objectives_ar,
          sectorId: program.sector_id ?? "",
          status: program.status,
          published: program.published === 1,
        }}
      />
    </AdminShell>
  );
}
