import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WorkflowApp } from "@/components/WorkflowApp";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("WorkflowApp", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
    useWorkflowStore.getState().resetToSample();
  });

  it("navigates across the 4 minimalist steps and opens settings modal", () => {
    render(<WorkflowApp />);

    // Step 1
    expect(screen.getByText("内容模式")).toBeInTheDocument();

    // Navigate to Step 2
    fireEvent.click(screen.getByText("下一步"));
    expect(screen.getByText("主标题")).toBeInTheDocument();

    // Navigate to Step 3 via stepper pill
    fireEvent.click(screen.getByText("视觉"));
    expect(screen.getByText("5:2 主题封面（1500 × 600）")).toBeInTheDocument();

    // Navigate to Step 4
    fireEvent.click(screen.getByText("导出"));
    expect(screen.getByText("导出 .docx")).toBeInTheDocument();

    // Open settings modal from top bar
    fireEvent.click(screen.getByText(/Google · 网页版/));
    expect(screen.getByRole("dialog", { name: "工作流与 API 设置" })).toBeInTheDocument();
  });
});
