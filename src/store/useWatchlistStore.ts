import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface WatchPageItem {
  id: string;
  label: string;
  url: string;
  keyword: string;
  lastCheckedAt?: string;
  lastStatus?: number;
  lastTitle?: string;
  lastHash?: string;
  lastSnippet?: string;
  keywordFound?: boolean;
  state: "idle" | "unchanged" | "changed" | "error";
  error?: string;
}

export interface WatchlistState {
  items: WatchPageItem[];
  addWatchItem: (label: string, url: string, keyword?: string) => void;
  removeWatchItem: (id: string) => void;
  updateWatchResult: (
    id: string,
    result: Partial<Omit<WatchPageItem, "id" | "label" | "url" | "keyword">>
  ) => void;
  resetWatchlist: () => void;
}

export const DEFAULT_WATCHLIST: WatchPageItem[] = [
  {
    id: "watch-openai-pricing",
    label: "OpenAI API 定价页",
    url: "https://openai.com/api/pricing/",
    keyword: "token",
    state: "idle",
  },
  {
    id: "watch-anthropic-pricing",
    label: "Anthropic 定价页",
    url: "https://www.anthropic.com/pricing",
    keyword: "Claude",
    state: "idle",
  },
  {
    id: "watch-artificial-analysis",
    label: "Artificial Analysis 榜单",
    url: "https://artificialanalysis.ai/",
    keyword: "Intelligence",
    state: "idle",
  },
  {
    id: "watch-betteropc",
    label: "BetterOPC 中文区",
    url: "https://betteropc.com",
    keyword: "AI",
    state: "idle",
  },
];

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set) => ({
      items: DEFAULT_WATCHLIST,

      addWatchItem: (label, url, keyword = "") =>
        set((state) => ({
          items: [
            {
              id: `watch-${Date.now()}`,
              label: label.trim() || url.trim(),
              url: url.trim(),
              keyword: keyword.trim(),
              state: "idle",
            },
            ...state.items,
          ],
        })),

      removeWatchItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),

      updateWatchResult: (id, result) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, ...result } : item
          ),
        })),

      resetWatchlist: () => set({ items: DEFAULT_WATCHLIST }),
    }),
    {
      name: "x-workflow-watchlist-v1",
    }
  )
);
