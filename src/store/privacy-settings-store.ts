import { create } from "zustand";

export type PrivacyVisibility = "everybody" | "contacts" | "nobody";

export type PrivacyKey =
  | "phoneNumber"
  | "lastSeen"
  | "profilePhotos"
  | "bio"
  | "birthday"
  | "forwardedMessagesLink"
  | "calls"
  | "voiceVideoMessages"
  | "messages"
  | "addMe";

type PrivacyVisibilitySettings = Record<PrivacyKey, PrivacyVisibility>;

interface PrivacySettings extends PrivacyVisibilitySettings {
  passcodeLockEnabled: boolean;
}

const STORAGE_KEY = "privacy-settings";

const defaultSettings: PrivacySettings = {
  phoneNumber: "contacts",
  lastSeen: "contacts",
  profilePhotos: "contacts",
  bio: "contacts",
  birthday: "contacts",
  forwardedMessagesLink: "everybody",
  calls: "contacts",
  voiceVideoMessages: "everybody",
  messages: "everybody",
  addMe: "everybody",
  passcodeLockEnabled: false,
};

function getStoredSettings(): PrivacySettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: PrivacySettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage may be unavailable (e.g. privacy mode); settings just won't persist.
  }
}

function extractSettings(state: PrivacySettings): PrivacySettings {
  return {
    phoneNumber: state.phoneNumber,
    lastSeen: state.lastSeen,
    profilePhotos: state.profilePhotos,
    bio: state.bio,
    birthday: state.birthday,
    forwardedMessagesLink: state.forwardedMessagesLink,
    calls: state.calls,
    voiceVideoMessages: state.voiceVideoMessages,
    messages: state.messages,
    addMe: state.addMe,
    passcodeLockEnabled: state.passcodeLockEnabled,
  };
}

interface PrivacyStore extends PrivacySettings {
  setPrivacy: (key: PrivacyKey, value: PrivacyVisibility) => void;
  togglePasscodeLock: () => void;
}

export const usePrivacySettingsStore = create<PrivacyStore>((set) => ({
  ...getStoredSettings(),
  setPrivacy: (key, value) =>
    set((state) => {
      const next = { ...extractSettings(state), [key]: value };
      persistSettings(next);
      return next;
    }),
  togglePasscodeLock: () =>
    set((state) => {
      const next = {
        ...extractSettings(state),
        passcodeLockEnabled: !state.passcodeLockEnabled,
      };
      persistSettings(next);
      return next;
    }),
}));
