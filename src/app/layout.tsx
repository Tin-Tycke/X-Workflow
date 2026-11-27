import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "X-Workflow — X 长文 & 测评文章生产工作流",
  description:
    "从全网热点搜索、细分方向、大范围收集消息、AI 自动写稿到 5:2 封面与 .docx 导出的一站式工作流",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-white text-zinc-900 antialiased">
        {children}
      </body>
    </html>
  );
}
