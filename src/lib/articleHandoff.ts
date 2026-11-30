import { renderCoverDataUrl } from "@/lib/coverSnapshot";
import { selectKeySourceLinks, runPublishChecks } from "@/lib/publishing";
import { useWorkflowStore } from "@/store/useWorkflowStore";
import type { ArticleProject, ArticleSection } from "@/types/workflow";

function sourceUrlsFor(project: ArticleProject): Array<{ url: string; title?: string; primary?: boolean }> {
  const primaryUrl = project.selectedHotTopic?.url?.trim();
  if (primaryUrl && !primaryUrl.includes("news.google.com")) {
    return [
      {
        url: primaryUrl,
        title: project.selectedHotTopic?.source || "本文核心原文",
        primary: true,
      },
    ];
  }
  const topic =
    project.selectedHotTopic?.title || project.topicKeyword || project.activeTitle;
  const rawLinks = [
    ...(project.firstReplyLinks ?? []),
    ...(project.intelItems ?? [])
      .filter((item) => item.selected && item.url)
      .map((item) => item.url as string),
  ];
  return selectKeySourceLinks(rawLinks, topic, primaryUrl, 2).map((url) => ({
    url,
    title: project.intelItems?.find((item) => item.url === url)?.title || "核心出处",
  }));
}

export async function attachSourceImages(
  project: ArticleProject,
  updateSection: (id: string, patch: Partial<ArticleSection>) => void,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const topic =
    project.selectedHotTopic?.title || project.topicKeyword || project.activeTitle;
  const sourceUrls = sourceUrlsFor(project);
  if (sourceUrls.length === 0) {
    return "没有可核的原文链接，配图已留空。发布前需要手动上传。";
  }
  try {
    const res = await fetchImpl("/api/tools/find-images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic,
        primaryUrl: project.selectedHotTopic?.url,
        sourceUrls,
        sections: project.sections.map((section) => ({
          id: section.id,
          heading: section.heading,
          content: section.content,
        })),
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      message?: string;
      error?: string;
      sectionMatches?: Record<
        string,
        { dataUrl: string; caption: string; sourceUrl: string; sourceTitle: string }
      >;
    };
    if (!res.ok || !data.ok) {
      return data.error || `配图请求失败（HTTP ${res.status}），已留空。发布前需要手动上传。`;
    }
    const matches = data.sectionMatches ?? {};
    let count = 0;
    for (const [sectionId, match] of Object.entries(matches)) {
      if (!match?.dataUrl) continue;
      count += 1;
      updateSection(sectionId, {
        imageDataUrl: match.dataUrl,
        imageCaption: match.caption,
        imageSourceUrl: match.sourceUrl,
        imageSourceTitle: match.sourceTitle,
        imageIsManual: false,
      });
    }
    if (count === 0) {
      return data.message || "没有对题配图，已留空。发布前需要手动上传。";
    }
    return data.message || `已挂上 ${count} 张配图，请核对后再发布。`;
  } catch {
    return "配图请求失败，已留空。发布前需要手动上传。";
  }
}

export function writeCoverDataUrl(project: ArticleProject): string {
  const dataUrl = renderCoverDataUrl({
    title: project.cover.title || project.activeTitle,
    subtitle: project.cover.subtitle,
    badge: project.cover.badge,
  });
  if (!dataUrl) {
    return "当前环境没能画出 5:2 封面，可到视觉步骤再导出。";
  }
  useWorkflowStore.getState().updateCover({
    dataUrl,
    title: project.cover.title || project.activeTitle,
    subtitle: project.cover.subtitle,
  });
  return "已生成 5:2 封面。";
}

export async function finishArticleHandoff(): Promise<void> {
  const store = useWorkflowStore.getState();
  const imageNotice = await attachSourceImages(store.project, store.updateSection);
  const coverNotice = writeCoverDataUrl(useWorkflowStore.getState().project);
  const report = runPublishChecks(useWorkflowStore.getState().project);
  const readyNote = report.ready
    ? "核查通过，可以交接给 X。仍需在 X 上自行点发布。"
    : "核查未通过，填入 X 已停用。";
  useWorkflowStore.getState().setHandoffNotice(`${imageNotice} ${coverNotice} ${readyNote}`);
  useWorkflowStore.getState().setStep(4);
}
