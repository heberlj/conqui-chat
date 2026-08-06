import { create } from "zustand";

export type InterfaceLanguage = "es" | "en" | "fr";

interface LanguageSettings {
  interfaceLanguage: InterfaceLanguage;
  showTranslateButton: boolean;
}

const STORAGE_KEY = "language-settings";

const defaultSettings: LanguageSettings = {
  interfaceLanguage: "es",
  showTranslateButton: false,
};

function getStoredSettings(): LanguageSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: LanguageSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage may be unavailable (e.g. privacy mode); settings just won't persist.
  }
}

interface LanguageStore extends LanguageSettings {
  setInterfaceLanguage: (language: InterfaceLanguage) => void;
  toggleShowTranslateButton: () => void;
}

export const useLanguageSettingsStore = create<LanguageStore>((set) => ({
  ...getStoredSettings(),
  setInterfaceLanguage: (language) =>
    set((state) => {
      const next = {
        interfaceLanguage: language,
        showTranslateButton: state.showTranslateButton,
      };
      persistSettings(next);
      return next;
    }),
  toggleShowTranslateButton: () =>
    set((state) => {
      const next = {
        interfaceLanguage: state.interfaceLanguage,
        showTranslateButton: !state.showTranslateButton,
      };
      persistSettings(next);
      return next;
    }),
}));

export const LANGUAGE_LABELS: Record<
  InterfaceLanguage,
  { native: string; english: string }
> = {
  es: { native: "Español", english: "Spanish" },
  en: { native: "English", english: "English" },
  fr: { native: "Français", english: "French" },
};
