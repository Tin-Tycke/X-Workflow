import type { ArticleProject, ContentMode } from "@/types/workflow";

export interface ContentModeMeta {
  id: ContentMode;
  name: string;
  badge: string;
  description: string;
  inputHint: string;
  defaultSections: Array<{ heading: string; placeholder: string }>;
}

export const CONTENT_MODES: ContentModeMeta[] = [
  {
    id: "rewrite",
    name: "爆款翻写 / 换角度二创",
    badge: "二创重构",
    description: "提炼他人高质量原文的核心论点，避免洗稿，以全新视角与结构重写 X 长文。",
    inputHint: "粘贴参考原文链接或核心内容，并写下你想切入的新视角...",
    defaultSections: [
      { heading: "一、为什么这件事被大多数人看反了", placeholder: "点破原文之外的新视角..." },
      { heading: "二、拆解背后的底层逻辑", placeholder: "结合自己的方法论拆解核心论点..." },
      { heading: "三、给创作者的 3 条可落地建议", placeholder: "提炼可执行的实操清单..." },
    ],
  },
  {
    id: "tool-review",
    name: "工具测评（红框实操）",
    badge: "核心特色",
    description: "图文并茂的实操测评，支持在操作截图上画统一风格红框 + 步骤序号。",
    inputHint: "填写工具名称、核心体验要点与实测场景...",
    defaultSections: [
      { heading: "一、它到底解决了什么痛点？", placeholder: "交代工具定位和适用场景..." },
      { heading: "二、3 步上手实操演示（附红框标注）", placeholder: "分步骤描述关键点击动作与截图说明..." },
      { heading: "三、真实体验优缺点与避坑指南", placeholder: "客观总结亮点、短板与付费建议..." },
    ],
  },
  {
    id: "industry-news",
    name: "行业新闻长贴",
    badge: "热点解读",
    description: "按「背景脉络 → 核心变化 → 影响分析 → 个人观点」快速产出高传播长贴。",
    inputHint: "粘贴热点事件、多条资讯素材或参考链接...",
    defaultSections: [
      { heading: "一、事件背景与核心变化", placeholder: "一句话讲清发生了什么..." },
      { heading: "二、对行业与普通人的直接影响", placeholder: "拆解 2-3 个关键影响面..." },
      { heading: "三、我的判断与后续观察点", placeholder: "输出鲜明个人观点..." },
    ],
  },
  {
    id: "agent-review",
    name: "Agent / Skill 测评",
    badge: "深度评测",
    description: "标准化评测目标 Agent 或 Skill：核心定位、实测表现、优缺点对比与上手建议。",
    inputHint: "填写 Agent / Skill 名称、能力说明与实测案例...",
    defaultSections: [
      { heading: "一、核心定位与能力边界", placeholder: "说明它适合解决哪类任务..." },
      { heading: "二、真实任务实测表现", placeholder: "记录输入、执行过程与输出质量..." },
      { heading: "三、优缺点对比与适用人群", placeholder: "给出横向对比与推荐使用姿势..." },
    ],
  },
];

export function getContentModeMeta(mode: ContentMode): ContentModeMeta {
  return CONTENT_MODES.find((m) => m.id === mode) ?? CONTENT_MODES[0];
}

export function createSampleProject(): ArticleProject {
  return {
    id: "sample-tool-review",
    mode: "tool-review",
    topicKeyword: "X-Workflow 本地长文生产工作流",
    referenceInput: "面向 X 长文与测评博主的一站式工作流：选题 → 结构化写稿 → 5:2 封面与红框标注 → 导出 Word。",
    angleInput: "从「单人日更长文如何把排版和标注时间压缩到 10 分钟」切入。",
    topicCandidates: [
      {
        id: "topic-1",
        title: "别再手动拼截图了：我用这套本地工作流，10 分钟搞定一篇带红框标注的 X 测评长文",
        angle: "效率痛点切入，突出 5:2 封面 + 红框标注 + Word 导出闭环",
        keyPoints: [
          "传统写 X 长文最耗时的不是写字，而是找图、裁 5:2 封面和给截图画红框",
          "支持 API 自动生成与 Grok/Muse/Gemini 网页版零成本双模式",
          "最终直接输出排版完整的 .docx 文档，随时备份与发布",
        ],
      },
      {
        id: "topic-2",
        title: "深度实测：如何把 X 长文生产标准化为 4 步流水线？",
        angle: "方法论视角，拆解 4 种高频内容模板",
        keyPoints: [
          "爆款翻写、工具测评、行业新闻、Agent 测评四种模板复用",
          "模块化分段写作 + 视觉包装解耦",
        ],
      },
    ],
    selectedTopicId: "topic-1",
    titleCandidates: [
      "别再手动拼截图了：我用这套本地工作流，10 分钟搞定一篇带红框标注的 X 测评长文",
      "X 长文博主提效指南：从选题到 5:2 封面与 .docx 导出，一套本地工具全打通",
      "零 API 成本也能跑的 X 测评流水线：支持 Google / ChatGPT / Muse / Grok 自由切换",
    ],
    activeTitle:
      "别再手动拼截图了：我用这套本地工作流，10 分钟搞定一篇带红框标注的 X 测评长文",
    intro:
      "写 X 长文和工具测评时，真正拖慢进度的往往不是灵感，而是重复性的杂活：反复切窗口调 AI、把封面裁成精确的 5:2、给十几张操作截图统一画红框标序号，最后还要重新整理成文档归档。",
    sections: [
      {
        id: "sec-1",
        heading: "一、双模式 AI 协同：有 API 用自动，没 API 用网页版",
        content:
          "右上角「API 设置」直接支持 Google Gemini、ChatGPT、Muse、Grok 四大主流模型自由切换，Key 仅保存在本地浏览器。如果你更习惯用网页版，也可以切到网页版协同模式，一键复制结构化 Prompt 并回填结果。",
        imageCaption: "图 1：右上角 API 与网页版 AI 双模式切换面板",
      },
      {
        id: "sec-2",
        heading: "二、四步流水线：把选题、写稿、视觉包装与导出拆开",
        content:
          "先定选题与角度，再在模块化编辑器里分段成稿；接着进入视觉包装阶段生成 1500×600 的 5:2 主题封面，并给测评截图画上统一风格的红框与步骤序号。",
        imageCaption: "图 2：四步流水线与模块化分段编辑界面",
      },
      {
        id: "sec-3",
        heading: "三、一键导出标准 .docx 与 X 纯文本",
        content:
          "全部确认后，点击导出即可生成包含主标题、5:2 封面、完整小标题正文与配图说明的 .docx Word 文档，同时支持一键复制 Markdown / 纯文本直接发 X。",
      },
    ],
    cta: "如果你也在持续输出 X 长文或 AI 工具测评，欢迎先在右上角配好你常用的模型，跑一遍这套 4 步流水线试试看。",
    cover: {
      title: "10 分钟搞定 X 测评长文",
      subtitle: "选题 → 分段写稿 → 5:2 封面与红框标注 → 导出 Word",
      badge: "X-WORKFLOW",
      theme: "obsidian",
    },
    updatedAt: new Date().toISOString(),
  };
}
