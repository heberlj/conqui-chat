import { create } from "zustand";

export type ChatCategory =
  | "contacts"
  | "otherPrivateChats"
  | "groupChats"
  | "channels";

export type AutoDownloadKind = "photos" | "videos" | "files";

export interface CategoryToggles {
  contacts: boolean;
  otherPrivateChats: boolean;
  groupChats: boolean;
  channels: boolean;
}

interface DataStorageSettings {
  autoDownloadPhotos: CategoryToggles;
  autoDownloadVideos: CategoryToggles;
  autoDownloadFiles: CategoryToggles;
  maxFileSizeMb: number;
}

export const MIN_FILE_SIZE_MB = 1;
export const MAX_FILE_SIZE_MB = 100;

const STORAGE_KEY = "data-storage-settings";

const defaultSettings: DataStorageSettings = {
  autoDownloadPhotos: {
    contacts: true,
    otherPrivateChats: true,
    groupChats: true,
    channels: true,
  },
  autoDownloadVideos: {
    contacts: true,
    otherPrivateChats: true,
    groupChats: true,
    channels: true,
  },
  autoDownloadFiles: {
    contacts: false,
    otherPrivateChats: false,
    groupChats: false,
    channels: false,
  },
  maxFileSizeMb: 10,
};

function getStoredSettings(): DataStorageSettings {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw);
    return {
      ...defaultSettings,
      ...parsed,
      autoDownloadPhotos: {
        ...defaultSettings.autoDownloadPhotos,
        ...parsed.autoDownloadPhotos,
      },
      autoDownloadVideos: {
        ...defaultSettings.autoDownloadVideos,
        ...parsed.autoDownloadVideos,
      },
      autoDownloadFiles: {
        ...defaultSettings.autoDownloadFiles,
        ...parsed.autoDownloadFiles,
      },
    };
  } catch {
    return defaultSettings;
  }
}

function persistSettings(settings: DataStorageSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage may be unavailable (e.g. privacy mode); settings just won't persist.
  }
}

function extractSettings(state: DataStorageSettings): DataStorageSettings {
  return {
    autoDownloadPhotos: state.autoDownloadPhotos,
    autoDownloadVideos: state.autoDownloadVideos,
    autoDownloadFiles: state.autoDownloadFiles,
    maxFileSizeMb: state.maxFileSizeMb,
  };
}

function keyFor(kind: AutoDownloadKind): keyof DataStorageSettings {
  if (kind === "photos") return "autoDownloadPhotos";
  if (kind === "videos") return "autoDownloadVideos";
  return "autoDownloadFiles";
}

interface DataStorageStore extends DataStorageSettings {
  toggleAutoDownload: (kind: AutoDownloadKind, category: ChatCategory) => void;
  setMaxFileSizeMb: (value: number) => void;
}

export const useDataStorageStore = create<DataStorageStore>((set) => ({
  ...getStoredSettings(),
  toggleAutoDownload: (kind, category) =>
    set((state) => {
      const key = keyFor(kind);
      const current = state[key] as CategoryToggles;
      const next = {
        ...extractSettings(state),
        [key]: { ...current, [category]: !current[category] },
      };
      persistSettings(next);
      return next;
    }),
  setMaxFileSizeMb: (value) =>
    set((state) => {
      const next = { ...extractSettings(state), maxFileSizeMb: value };
      persistSettings(next);
      return next;
    }),
}));
