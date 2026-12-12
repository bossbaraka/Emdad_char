import { notFound } from "next/navigation";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { ProjectForm } from "../project-form";
import { getProjectById } from "@/modules/projects/service";
import { formatMoney } from "@/lib/money";
import { listSectors } from "@/modules/organization/service";
import { listProgramsForSelect } from "@/modules/programs/service";

export const dynamic = "force-dynamic";

const dateOnly = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export default async function EditProjectPage({ params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  const user = await requireUser();
  const project = await getProjectById(params.id);
  if (!can(user, "projects.update")) return <Denied />;
  if (!project) notFound();

  const sectors = await listSectors();
  const programs = await listProgramsForSelect();

  return (
    <AdminShell
      user={user}
      current="/admin/projects"
      title={project.title_en}
      subtitle={`${project.status.replace(/_/g, " ").toLowerCase()} · ${project.published ? "published" : "not public"} · raised ${formatMoney(project.raised, "USD", "en")} of ${formatMoney(project.budget, "USD", "en")}`}
    >
      <ProjectForm
        canPublish={can(user, "projects.publish")}
        sectors={sectors.map((s) => ({ id: s.id, name_en: s.name_en }))}
        programs={programs}
        initial={{
          id: project.id,
          titleEn: project.title_en,
          titleAr: project.title_ar,
          descEn: project.desc_en,
          descAr: project.desc_ar,
          sectorId: project.sector_id ?? "",
          programId: project.program_id ?? "",
          location: project.location,
          startDate: dateOnly(project.start_date),
          endDate: dateOnly(project.end_date),
          status: project.status,
          targetBeneficiaries: project.target_beneficiaries,
          budget: project.budget,
          spent: project.spent,
          progress: project.progress,
          imageUrl: project.image_url ?? "",
          published: project.published === 1,
        }}
      />
    </AdminShell>
  );
}
