import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsModal } from "@/components/SettingsModal";
import { useSettingsStore } from "@/store/useSettingsStore";

describe("SettingsModal", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().resetAllSettings();
  });

  it("allows selecting Google, ChatGPT, Muse, and Grok and validating API key", () => {
    const onClose = vi.fn();
    render(<SettingsModal open={true} onClose={onClose} />);

    expect(screen.getByText("Google")).toBeInTheDocument();
    expect(screen.getByText("ChatGPT")).toBeInTheDocument();
    expect(screen.getByText("Muse")).toBeInTheDocument();
    expect(screen.getByText("Grok")).toBeInTheDocument();

    // Switch to Muse
    fireEvent.click(screen.getByText("Muse"));
    expect(useSettingsStore.getState().activeProvider).toBe("muse");

    // Validate before entering key -> warning
    fireEvent.click(screen.getByText("校验当前配置"));
    expect(screen.getByText("未填写 API Key")).toBeInTheDocument();

    // Enter API key and validate -> success
    const keyInput = screen.getByLabelText("API Key");
    fireEvent.change(keyInput, { target: { value: "muse-secret-key-9999" } });
    fireEvent.click(screen.getByText("校验当前配置"));
    expect(screen.getByText(/Muse.*配置有效/)).toBeInTheDocument();
  });

  it("switches to author profile tab and updates handle", () => {
    render(<SettingsModal open={true} onClose={vi.fn()} />);

    fireEvent.click(screen.getByText("创作者人设与偏好"));
    const handleInput = screen.getByLabelText("X 账号 Handle");
    fireEvent.change(handleInput, { target: { value: "@custom_creator" } });

    expect(useSettingsStore.getState().author.handle).toBe("@custom_creator");
  });
});
