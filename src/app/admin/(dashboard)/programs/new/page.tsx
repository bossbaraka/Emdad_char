import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { ProgramForm } from "../program-form";
import { listSectors } from "@/modules/organization/service";

export const dynamic = "force-dynamic";

export default async function NewProgramPage() {
  const user = await requireUser();
  if (!can(user, "programs.manage")) return <Denied />;

  const sectors = await listSectors();

  return (
    <AdminShell user={user} current="/admin/programs" title="New program" subtitle="Long-term organizational program">
      <ProgramForm
        canPublish={can(user, "projects.publish")}
        sectors={sectors.map((s) => ({ id: s.id, name_en: s.name_en }))}
        initial={{ titleEn: "", titleAr: "", descEn: "", descAr: "", objectivesEn: "", objectivesAr: "", sectorId: "", status: "DRAFT", published: false }}
      />
    </AdminShell>
  );
}
