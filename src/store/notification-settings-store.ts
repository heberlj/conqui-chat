import { create } from "zustand";

interface NotificationSettings {
  privateChatsEnabled: boolean;
  privateChatsPreview: boolean;
  groupsEnabled: boolean;
  groupsPreview: boolean;
}

const STORAGE_KEY = "notification-settings";

const defaultSettings: NotificationSettings = {
  privateChatsEnabled: true,
  privateChatsPreview: true,
  groupsEnabled: true,
  groupsPreview: true,
};

function getStoredSettings(): NotificationSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: NotificationSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage may be unavailable (e.g. privacy mode); settings just won't persist.
  }
}

function extractSettings(state: NotificationSettings): NotificationSettings {
  return {
    privateChatsEnabled: state.privateChatsEnabled,
    privateChatsPreview: state.privateChatsPreview,
    groupsEnabled: state.groupsEnabled,
    groupsPreview: state.groupsPreview,
  };
}

interface NotificationSettingsStore extends NotificationSettings {
  togglePrivateChatsEnabled: () => void;
  togglePrivateChatsPreview: () => void;
  toggleGroupsEnabled: () => void;
  toggleGroupsPreview: () => void;
}

export const useNotificationSettingsStore = create<NotificationSettingsStore>(
  (set) => ({
    ...getStoredSettings(),
    togglePrivateChatsEnabled: () =>
      set((state) => {
        const next = {
          ...extractSettings(state),
          privateChatsEnabled: !state.privateChatsEnabled,
        };
        persistSettings(next);
        return next;
      }),
    togglePrivateChatsPreview: () =>
      set((state) => {
        const next = {
          ...extractSettings(state),
          privateChatsPreview: !state.privateChatsPreview,
        };
        persistSettings(next);
        return next;
      }),
    toggleGroupsEnabled: () =>
      set((state) => {
        const next = {
          ...extractSettings(state),
          groupsEnabled: !state.groupsEnabled,
        };
        persistSettings(next);
        return next;
      }),
    toggleGroupsPreview: () =>
      set((state) => {
        const next = {
          ...extractSettings(state),
          groupsPreview: !state.groupsPreview,
        };
        persistSettings(next);
        return next;
      }),
  })
);
