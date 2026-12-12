import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { CampaignForm } from "../campaign-form";
import { listAllProjects } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export default async function NewCampaignPage() {
  const user = await requireUser();
  if (!can(user, "campaigns.manage")) return <Denied />;
  const projects = await listAllProjects();

  return (
    <AdminShell user={user} current="/admin/campaigns" title="New campaign" subtitle="General or project-specific initiative">
      <CampaignForm
        projects={projects.map((p) => ({ id: p.id, title_en: p.title_en }))}
        initial={{ titleEn: "", titleAr: "", descEn: "", descAr: "", target: 0, deadline: "", status: "DRAFT", projectId: "", imageUrl: "" }}
      />
    </AdminShell>
  );
}
