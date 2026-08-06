import { create } from "zustand";

export type TimeFormat = "12h" | "24h";
export type SendShortcut = "enter" | "ctrl-enter";

interface GeneralSettings {
  fontSize: number;
  timeFormat: TimeFormat;
  sendShortcut: SendShortcut;
  autoTextReplacements: boolean;
}

export const MIN_FONT_SIZE = 12;
export const MAX_FONT_SIZE = 20;

const STORAGE_KEY = "general-settings";

const defaultSettings: GeneralSettings = {
  fontSize: 15,
  timeFormat: "24h",
  sendShortcut: "enter",
  autoTextReplacements: true,
};

function getStoredSettings(): GeneralSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: GeneralSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage may be unavailable (e.g. privacy mode); settings just won't persist.
  }
}

function applyFontSize(fontSize: number) {
  if (typeof document === "undefined") return;
  document.documentElement.style.setProperty(
    "--message-font-size",
    `${fontSize}px`
  );
}

function extractSettings(state: GeneralSettings): GeneralSettings {
  return {
    fontSize: state.fontSize,
    timeFormat: state.timeFormat,
    sendShortcut: state.sendShortcut,
    autoTextReplacements: state.autoTextReplacements,
  };
}

interface GeneralSettingsStore extends GeneralSettings {
  setFontSize: (fontSize: number) => void;
  setTimeFormat: (timeFormat: TimeFormat) => void;
  setSendShortcut: (sendShortcut: SendShortcut) => void;
  toggleAutoTextReplacements: () => void;
}

const initialSettings = getStoredSettings();
applyFontSize(initialSettings.fontSize);

export const useGeneralSettingsStore = create<GeneralSettingsStore>((set) => ({
  ...initialSettings,
  setFontSize: (fontSize) =>
    set((state) => {
      const next = { ...extractSettings(state), fontSize };
      applyFontSize(fontSize);
      persistSettings(next);
      return next;
    }),
  setTimeFormat: (timeFormat) =>
    set((state) => {
      const next = { ...extractSettings(state), timeFormat };
      persistSettings(next);
      return next;
    }),
  setSendShortcut: (sendShortcut) =>
    set((state) => {
      const next = { ...extractSettings(state), sendShortcut };
      persistSettings(next);
      return next;
    }),
  toggleAutoTextReplacements: () =>
    set((state) => {
      const next = {
        ...extractSettings(state),
        autoTextReplacements: !state.autoTextReplacements,
      };
      persistSettings(next);
      return next;
    }),
}));
