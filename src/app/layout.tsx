import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "X-Workflow — X 长文 & 测评文章生产工作流",
  description:
    "从选题、结构化写稿、5:2 封面与红框截图到 .docx 导出的一站式 X 长文生产工具",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
