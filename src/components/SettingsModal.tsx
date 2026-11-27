"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  X,
  AlertCircle,
} from "lucide-react";
import {
  AI_PROVIDER_IDS,
  maskApiKey,
  validateProviderConfig,
} from "@/lib/providers";
import { useSettingsStore } from "@/store/useSettingsStore";
import type { AIProviderId } from "@/types/workflow";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingsTab = "ai" | "author";

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const {
    collabMode,
    activeProvider,
    providers,
    author,
    autoSave,
    setCollabMode,
    setActiveProvider,
    updateProvider,
    resetProvider,
    updateAuthor,
    setAutoSave,
    resetAllSettings,
  } = useSettingsStore();

  const [tab, setTab] = useState<SettingsTab>("ai");
  const [editingProvider, setEditingProvider] =
    useState<AIProviderId>(activeProvider);
  const [showKey, setShowKey] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!open) return null;

  const currentProvider = providers[editingProvider];

  const handleSelectProvider = (id: AIProviderId) => {
    setEditingProvider(id);
    setActiveProvider(id);
    setShowKey(false);
    setCheckResult(null);
  };

  const handleValidate = () => {
    const res = validateProviderConfig(currentProvider);
    if (res.valid) {
      setCheckResult({
        ok: true,
        message: `${currentProvider.name} 配置有效（模型：${currentProvider.model}，Key：${maskApiKey(
          currentProvider.apiKey
        )}）`,
      });
    } else {
      setCheckResult({
        ok: false,
        message: res.reason ?? "配置不完整",
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="工作流与 API 设置"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                API 与工作流设置
              </h2>
              <p className="text-xs text-zinc-400">
                支持 Google / ChatGPT / Muse / Grok 自由切换，Key 仅保存在本地浏览器
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-zinc-800 px-6 pt-3">
          <button
            type="button"
            onClick={() => setTab("ai")}
            className={`flex items-center gap-2 border-b-2 px-3 pb-2.5 text-sm font-medium transition ${
              tab === "ai"
                ? "border-indigo-500 text-zinc-100"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            AI 模型与 API 设置
          </button>
          <button
            type="button"
            onClick={() => setTab("author")}
            className={`flex items-center gap-2 border-b-2 px-3 pb-2.5 text-sm font-medium transition ${
              tab === "author"
                ? "border-indigo-500 text-zinc-100"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <User className="h-4 w-4" />
            创作者人设与偏好
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === "ai" ? (
            <div className="space-y-6">
              {/* Dual collaboration mode */}
              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400">
                  协作模式
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCollabMode("api")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      collabMode === "api"
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                        <KeyRound className="h-4 w-4 text-indigo-400" />
                        模式 A：API 全自动模式
                      </span>
                      {collabMode === "api" && (
                        <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                          当前使用
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400">
                      配置 API Key 后，一键自动生成选题、多版标题与结构化正文。
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCollabMode("web")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      collabMode === "web"
                        ? "border-emerald-500 bg-emerald-500/10"
                        : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                        <Globe className="h-4 w-4 text-emerald-400" />
                        模式 B：网页版 AI 协同（零 API 成本）
                      </span>
                      {collabMode === "web" && (
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                          当前使用
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400">
                      无需 API Key，一键复制结构化 Prompt 到网页版生成后再粘贴回填。
                    </p>
                  </button>
                </div>
              </div>

              {/* Provider Selector */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    选择 AI 服务商（点击切换当前默认模型）
                  </label>
                  <span className="text-xs text-zinc-500">
                    当前默认：{providers[activeProvider].name}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {AI_PROVIDER_IDS.map((id) => {
                    const p = providers[id];
                    const isSelected = editingProvider === id;
                    const isConfigured = validateProviderConfig(p).valid;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectProvider(id)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-indigo-500 bg-indigo-500/10"
                            : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-semibold text-zinc-100">
                            {p.shortName}
                          </span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isConfigured ? "bg-emerald-400" : "bg-zinc-600"
                            }`}
                            title={isConfigured ? "已配置 API Key" : "未配置 API Key"}
                          />
                        </div>
                        <span className="mt-1 truncate text-[11px] text-zinc-400">
                          {p.model}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Provider Configuration Card */}
              <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {currentProvider.name}
                      </h3>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-300">
                        {currentProvider.protocol === "gemini"
                          ? "Gemini 协议"
                          : "OpenAI 兼容协议"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {currentProvider.description}
                    </p>
                  </div>
                  <a
                    href={currentProvider.webUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 transition hover:border-zinc-500 hover:text-white"
                  >
                    打开网页版
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* API Key */}
                <div>
                  <label
                    htmlFor="provider-api-key"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    API Key
                  </label>
                  <div className="relative">
                    <input
                      id="provider-api-key"
                      type={showKey ? "text" : "password"}
                      value={currentProvider.apiKey}
                      onChange={(e) => {
                        updateProvider(editingProvider, { apiKey: e.target.value });
                        setCheckResult(null);
                      }}
                      placeholder={`输入 ${currentProvider.shortName} API Key（网页版模式可留空）`}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-3 pr-10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Base URL & Model */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="provider-base-url"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Base URL（支持自定义代理/中转）
                    </label>
                    <input
                      id="provider-base-url"
                      type="text"
                      value={currentProvider.baseUrl}
                      onChange={(e) => {
                        updateProvider(editingProvider, { baseUrl: e.target.value });
                        setCheckResult(null);
                      }}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="provider-model"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      默认模型
                    </label>
                    <input
                      id="provider-model"
                      type="text"
                      value={currentProvider.model}
                      onChange={(e) => {
                        updateProvider(editingProvider, { model: e.target.value });
                        setCheckResult(null);
                      }}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {currentProvider.suggestedModels.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updateProvider(editingProvider, { model: m })
                          }
                          className={`rounded px-2 py-0.5 text-[11px] transition ${
                            currentProvider.model === m
                              ? "bg-indigo-500/20 text-indigo-300"
                              : "bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions & Validation feedback */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleValidate}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                      校验当前配置
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetProvider(editingProvider);
                        setCheckResult(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      恢复默认
                    </button>
                  </div>
                  <span className="text-[11px] text-zinc-500">
                    仅存储于本机 localStorage，不会上传服务器
                  </span>
                </div>

                {checkResult && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                      checkResult.ok
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {checkResult.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{checkResult.message}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="author-handle"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    X 账号 Handle
                  </label>
                  <input
                    id="author-handle"
                    type="text"
                    value={author.handle}
                    onChange={(e) => updateAuthor({ handle: e.target.value })}
                    placeholder="@your_handle"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="author-display-name"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    展示昵称 / 栏目标签
                  </label>
                  <input
                    id="author-display-name"
                    type="text"
                    value={author.displayName}
                    onChange={(e) =>
                      updateAuthor({ displayName: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="author-persona"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  账号人设定位
                </label>
                <textarea
                  id="author-persona"
                  rows={2}
                  value={author.persona}
                  onChange={(e) => updateAuthor({ persona: e.target.value })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="author-style"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  参考文风要求
                </label>
                <textarea
                  id="author-style"
                  rows={2}
                  value={author.styleReference}
                  onChange={(e) =>
                    updateAuthor({ styleReference: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
                <div>
                  <div className="text-sm font-medium text-zinc-200">
                    本地自动保存草稿
                  </div>
                  <div className="text-xs text-zinc-400">
                    编辑内容与配置实时写入 localStorage，刷新页面不丢失
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(e) => setAutoSave(e.target.checked)}
                  aria-label="开启本地自动保存"
                  className="h-4 w-4 accent-indigo-500"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={resetAllSettings}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400 transition hover:border-red-500/40 hover:text-red-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重置全部设置
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-800 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
          >
            完成并保存
          </button>
        </div>
      </div>
    </div>
  );
}
