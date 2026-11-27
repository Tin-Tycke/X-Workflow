"use client";

import { useState } from "react";
import {
  AlertCircle,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="工作流与 API 设置"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900">
                API 与工作流设置
              </h2>
              <p className="text-xs text-zinc-500">
                支持 Google / ChatGPT / Muse / Grok 自由切换，Key 仅保存在本地浏览器
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-zinc-100 px-6 pt-3">
          <button
            type="button"
            onClick={() => setTab("ai")}
            className={`flex items-center gap-2 border-b-2 px-3 pb-2.5 text-sm font-medium transition ${
              tab === "ai"
                ? "border-indigo-600 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-800"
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
                ? "border-indigo-600 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-800"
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
              <div>
                <label className="mb-2 block text-xs font-medium text-zinc-500">
                  协作模式
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCollabMode("api")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      collabMode === "api"
                        ? "border-indigo-500 bg-indigo-50/50"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                        <KeyRound className="h-4 w-4 text-indigo-600" />
                        模式 A：API 全自动模式
                      </span>
                      {collabMode === "api" && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          当前使用
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      配置 API Key 后，一键由 AI 自动撰写完整文章与多版标题。
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCollabMode("web")}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      collabMode === "web"
                        ? "border-emerald-500 bg-emerald-50/50"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
                        <Globe className="h-4 w-4 text-emerald-600" />
                        模式 B：网页版 AI 协同（零 API 成本）
                      </span>
                      {collabMode === "web" && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          当前使用
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      无需 API Key，一键复制结构化 Prompt 到网页版生成后再粘贴回填。
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-500">
                    选择 AI 服务商
                  </label>
                  <span className="text-xs text-zinc-400">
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
                            ? "border-indigo-500 bg-indigo-50/50"
                            : "border-zinc-200 bg-white hover:border-zinc-300"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-semibold text-zinc-900">
                            {p.shortName}
                          </span>
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isConfigured ? "bg-emerald-500" : "bg-zinc-300"
                            }`}
                            title={isConfigured ? "已配置 API Key" : "未配置 API Key"}
                          />
                        </div>
                        <span className="mt-1 truncate text-[11px] text-zinc-500">
                          {p.model}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-900">
                        {currentProvider.name}
                      </h3>
                      <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[11px] text-zinc-700">
                        {currentProvider.protocol === "gemini"
                          ? "Gemini 协议"
                          : "OpenAI 兼容协议"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {currentProvider.description}
                    </p>
                  </div>
                  <a
                    href={currentProvider.webUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-700 transition hover:bg-zinc-50"
                  >
                    打开网页版
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div>
                  <label
                    htmlFor="provider-api-key"
                    className="mb-1.5 block text-xs font-medium text-zinc-700"
                  >
                    API Key
                  </label>
                  <div className="relative">
                    <input
                      id="provider-api-key"
                      type={showKey ? "text" : "password"}
                      value={currentProvider.apiKey}
                      onChange={(e) => {
                        updateProvider(editingProvider, {
                          apiKey: e.target.value,
                        });
                        setCheckResult(null);
                      }}
                      placeholder={`输入 ${currentProvider.shortName} API Key（网页版模式可留空）`}
                      className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-3 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="provider-base-url"
                      className="mb-1.5 block text-xs font-medium text-zinc-700"
                    >
                      Base URL（支持自定义代理/中转）
                    </label>
                    <input
                      id="provider-base-url"
                      type="text"
                      value={currentProvider.baseUrl}
                      onChange={(e) => {
                        updateProvider(editingProvider, {
                          baseUrl: e.target.value,
                        });
                        setCheckResult(null);
                      }}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="provider-model"
                      className="mb-1.5 block text-xs font-medium text-zinc-700"
                    >
                      默认模型
                    </label>
                    <input
                      id="provider-model"
                      type="text"
                      value={currentProvider.model}
                      onChange={(e) => {
                        updateProvider(editingProvider, {
                          model: e.target.value,
                        });
                        setCheckResult(null);
                      }}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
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
                              ? "bg-indigo-100 font-medium text-indigo-700"
                              : "bg-zinc-200/70 text-zinc-600 hover:text-zinc-900"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleValidate}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                      校验当前配置
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetProvider(editingProvider);
                        setCheckResult(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-zinc-500 transition hover:bg-zinc-200/60 hover:text-zinc-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      恢复默认
                    </button>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    仅存储于本机 localStorage
                  </span>
                </div>

                {checkResult && (
                  <div
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                      checkResult.ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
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
                    className="mb-1.5 block text-xs font-medium text-zinc-700"
                  >
                    X 账号 Handle
                  </label>
                  <input
                    id="author-handle"
                    type="text"
                    value={author.handle}
                    onChange={(e) => updateAuthor({ handle: e.target.value })}
                    placeholder="@your_handle"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="author-display-name"
                    className="mb-1.5 block text-xs font-medium text-zinc-700"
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
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="author-persona"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  账号人设定位
                </label>
                <textarea
                  id="author-persona"
                  rows={2}
                  value={author.persona}
                  onChange={(e) => updateAuthor({ persona: e.target.value })}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="author-style"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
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
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="author-voice-rules"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  我的口吻与写作铁律（AI 生成时强制注入）
                </label>
                <textarea
                  id="author-voice-rules"
                  rows={8}
                  value={author.voiceRules ?? ""}
                  onChange={(e) =>
                    updateAuthor({ voiceRules: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs leading-relaxed text-zinc-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                <div>
                  <div className="text-sm font-medium text-zinc-900">
                    本地自动保存草稿
                  </div>
                  <div className="text-xs text-zinc-500">
                    编辑内容与配置实时写入 localStorage，刷新页面不丢失
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(e) => setAutoSave(e.target.checked)}
                  aria-label="开启本地自动保存"
                  className="h-4 w-4 accent-indigo-600"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={resetAllSettings}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs text-zinc-500 transition hover:border-red-300 hover:text-red-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重置全部设置
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
          >
            完成并保存
          </button>
        </div>
      </div>
    </div>
  );
}
