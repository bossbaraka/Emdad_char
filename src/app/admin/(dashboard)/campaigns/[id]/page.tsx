import { notFound } from "next/navigation";
import { requireUser } from "@/modules/identity/guard";
import { can } from "@/modules/identity/service";
import { AdminShell, Denied } from "@/components/admin/shell";
import { CampaignForm } from "../campaign-form";
import { getCampaignById } from "@/modules/campaigns/service";
import { formatMoney } from "@/lib/money";
import { listAllProjects } from "@/modules/projects/service";

export const dynamic = "force-dynamic";

export default async function EditCampaignPage({ params: pendingParams }: { params: Promise<{ id: string }> }) {
  const params = await pendingParams;
  const user = await requireUser();
  if (!can(user, "campaigns.manage")) return <Denied />;
  const campaign = await getCampaignById(params.id);
  if (!campaign) notFound();
  const projects = await listAllProjects();

  return (
    <AdminShell user={user} current="/admin/campaigns" title={campaign.title_en} subtitle={`${campaign.status.toLowerCase()} · raised ${formatMoney(campaign.raised, "USD", "en")} of ${formatMoney(campaign.target, "USD", "en")}`}>
      <CampaignForm
        projects={projects.map((p) => ({ id: p.id, title_en: p.title_en }))}
        initial={{
          id: campaign.id,
          titleEn: campaign.title_en,
          titleAr: campaign.title_ar,
          descEn: campaign.desc_en,
          descAr: campaign.desc_ar,
          target: campaign.target,
          deadline: campaign.deadline ? campaign.deadline.slice(0, 10) : "",
          status: campaign.status,
          projectId: campaign.project_id ?? "",
          imageUrl: campaign.image_url ?? "",
        }}
      />
    </AdminShell>
  );
}
