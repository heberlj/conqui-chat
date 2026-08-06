"use client";

import type { ReactNode } from "react";
import { BackIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import {
  MAX_FILE_SIZE_MB,
  MIN_FILE_SIZE_MB,
  useDataStorageStore,
  type ChatCategory,
} from "@/store/data-storage-store";

interface DataStorageViewProps {
  onBack: () => void;
}

const CATEGORIES: { id: ChatCategory; label: string }[] = [
  { id: "contacts", label: "Contactos" },
  { id: "otherPrivateChats", label: "Otros chats privados" },
  { id: "groupChats", label: "Grupos" },
  { id: "channels", label: "Canales" },
];

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
      {children}
    </p>
  );
}

function CategoryRow({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
    >
      <Checkbox checked={checked} />
      <span className="text-sm text-tg-text">{label}</span>
    </button>
  );
}

export function DataStorageView({ onBack }: DataStorageViewProps) {
  const autoDownloadPhotos = useDataStorageStore(
    (state) => state.autoDownloadPhotos
  );
  const autoDownloadVideos = useDataStorageStore(
    (state) => state.autoDownloadVideos
  );
  const autoDownloadFiles = useDataStorageStore(
    (state) => state.autoDownloadFiles
  );
  const maxFileSizeMb = useDataStorageStore((state) => state.maxFileSizeMb);
  const toggleAutoDownload = useDataStorageStore(
    (state) => state.toggleAutoDownload
  );
  const setMaxFileSizeMb = useDataStorageStore(
    (state) => state.setMaxFileSizeMb
  );

  const filePercent =
    ((maxFileSizeMb - MIN_FILE_SIZE_MB) / (MAX_FILE_SIZE_MB - MIN_FILE_SIZE_MB)) *
    100;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-tg-border px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver"
          className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
        >
          <BackIcon className="h-5 w-5" />
        </button>
        <h2 className="flex-1 text-lg font-semibold text-tg-text">
          Datos y almacenamiento
        </h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col gap-1.5">
          <SectionLabel>Descargar fotos automáticamente</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {CATEGORIES.map((category) => (
              <CategoryRow
                key={category.id}
                label={category.label}
                checked={autoDownloadPhotos[category.id]}
                onClick={() => toggleAutoDownload("photos", category.id)}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Descargar videos y GIFs automáticamente</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {CATEGORIES.map((category) => (
              <CategoryRow
                key={category.id}
                label={category.label}
                checked={autoDownloadVideos[category.id]}
                onClick={() => toggleAutoDownload("videos", category.id)}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Descargar archivos automáticamente</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {CATEGORIES.map((category) => (
              <CategoryRow
                key={category.id}
                label={category.label}
                checked={autoDownloadFiles[category.id]}
                onClick={() => toggleAutoDownload("files", category.id)}
              />
            ))}
            <div className="px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-tg-text">
                  Tamaño máximo de archivo
                </p>
                <span className="text-sm text-tg-text-secondary">
                  hasta {maxFileSizeMb}MB
                </span>
              </div>
              <input
                type="range"
                min={MIN_FILE_SIZE_MB}
                max={MAX_FILE_SIZE_MB}
                step={1}
                value={maxFileSizeMb}
                onChange={(event) =>
                  setMaxFileSizeMb(Number(event.target.value))
                }
                className="mt-2.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(to right, var(--tg-blue) ${filePercent}%, var(--tg-border) ${filePercent}%)`,
                }}
                aria-label="Tamaño máximo de archivo"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
