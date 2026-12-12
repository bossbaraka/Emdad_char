import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { ProjectForm } from "../project-form";
import { listSectors } from "@/modules/organization/service";
import { listProgramsForSelect } from "@/modules/programs/service";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const user = await requireUser();
  if (!can(user, "projects.create")) return <Denied />;

  const sectors = await listSectors();
  const programs = await listProgramsForSelect();

  return (
    <AdminShell user={user} current="/admin/projects" title="New project" subtitle="Create a humanitarian intervention">
      <ProjectForm
        canPublish={can(user, "projects.publish")}
        sectors={sectors.map((s) => ({ id: s.id, name_en: s.name_en }))}
        programs={programs}
        initial={{
          titleEn: "", titleAr: "", descEn: "", descAr: "",
          sectorId: "", programId: "", location: "Gaza", startDate: "", endDate: "",
          status: "PLANNED", targetBeneficiaries: 0, budget: 0, spent: 0, progress: 0,
          imageUrl: "", published: false,
        }}
      />
    </AdminShell>
  );
}
