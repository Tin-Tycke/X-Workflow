import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TopBar } from "@/components/TopBar";
import { idbStorage } from "@/lib/idbStorage";
import { parseDataUrlImage } from "@/lib/publishing";
import { useWorkflowStore } from "@/store/useWorkflowStore";

describe("P0 reliability upgrades", () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.getState().resetToSample();
  });

  it("parses PNG, JPEG, and WebP data URLs with matching file extensions", () => {
    const png = parseDataUrlImage("data:image/png;base64,AAAA");
    expect(png).toEqual({ base64: "AAAA", ext: "png" });

    const jpeg = parseDataUrlImage("data:image/jpeg;base64,BBBB");
    expect(jpeg).toEqual({ base64: "BBBB", ext: "jpg" });

    const webp = parseDataUrlImage("data:image/webp;base64,CCCC");
    expect(webp).toEqual({ base64: "CCCC", ext: "webp" });

    expect(parseDataUrlImage("https://example.com/a.png")).toBeNull();
  });

  it("persists and removes payloads via idbStorage with graceful fallback", async () => {
    await idbStorage.setItem("test-k", '{"hello":"world"}');
    expect(await idbStorage.getItem("test-k")).toBe('{"hello":"world"}');
    await idbStorage.removeItem("test-k");
    expect(await idbStorage.getItem("test-k")).toBeNull();
  });

  it("requires a second confirmation click before resetting the active draft in TopBar", () => {
    useWorkflowStore.getState().setActiveTitle("我的未保存草稿标题");

    render(
      <TopBar onOpenSettings={vi.fn()} onOpenLiveChecks={vi.fn()} />
    );

    // First click opens inline confirmation without resetting
    fireEvent.click(screen.getByTitle("重置为初始状态"));
    expect(screen.getByText("清空当前稿？")).toBeInTheDocument();
    expect(useWorkflowStore.getState().project.activeTitle).toBe(
      "我的未保存草稿标题"
    );

    // Cancel keeps the draft intact
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(useWorkflowStore.getState().project.activeTitle).toBe(
      "我的未保存草稿标题"
    );

    // Confirm actually resets
    fireEvent.click(screen.getByTitle("重置为初始状态"));
    fireEvent.click(screen.getByRole("button", { name: "确认" }));
    expect(useWorkflowStore.getState().project.activeTitle).not.toBe(
      "我的未保存草稿标题"
    );
  });
});
