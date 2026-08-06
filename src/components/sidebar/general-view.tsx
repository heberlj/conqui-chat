"use client";

import type { ReactNode } from "react";
import { BackIcon, WallpaperIcon } from "@/components/icons";
import { Radio } from "@/components/ui/radio";
import { Checkbox } from "@/components/ui/checkbox";
import { useThemeStore, type ThemeMode } from "@/store/theme-store";
import {
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  useGeneralSettingsStore,
  type SendShortcut,
  type TimeFormat,
} from "@/store/general-settings-store";

interface GeneralViewProps {
  onBack: () => void;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
      {children}
    </p>
  );
}

function RadioRow({
  label,
  subtitle,
  checked,
  onClick,
}: {
  label: string;
  subtitle?: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
    >
      <Radio checked={checked} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-tg-text">{label}</p>
        {subtitle && (
          <p className="text-xs text-tg-text-secondary">{subtitle}</p>
        )}
      </div>
    </button>
  );
}

export function GeneralView({ onBack }: GeneralViewProps) {
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  const fontSize = useGeneralSettingsStore((state) => state.fontSize);
  const setFontSize = useGeneralSettingsStore((state) => state.setFontSize);
  const timeFormat = useGeneralSettingsStore((state) => state.timeFormat);
  const setTimeFormat = useGeneralSettingsStore((state) => state.setTimeFormat);
  const sendShortcut = useGeneralSettingsStore((state) => state.sendShortcut);
  const setSendShortcut = useGeneralSettingsStore(
    (state) => state.setSendShortcut
  );
  const autoTextReplacements = useGeneralSettingsStore(
    (state) => state.autoTextReplacements
  );
  const toggleAutoTextReplacements = useGeneralSettingsStore(
    (state) => state.toggleAutoTextReplacements
  );

  const fontSizePercent =
    ((fontSize - MIN_FONT_SIZE) / (MAX_FONT_SIZE - MIN_FONT_SIZE)) * 100;

  const themeOptions: { id: ThemeMode; label: string }[] = [
    { id: "light", label: "Claro" },
    { id: "dark", label: "Oscuro" },
    { id: "system", label: "Sistema" },
  ];

  const timeFormatOptions: { id: TimeFormat; label: string }[] = [
    { id: "12h", label: "12 horas" },
    { id: "24h", label: "24 horas" },
  ];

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
        <h2 className="flex-1 text-lg font-semibold text-tg-text">General</h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col gap-1.5">
          <SectionLabel>Ajustes</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            <div className="px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-tg-text">
                  Tamaño de fuente de los mensajes
                </p>
                <span className="text-sm text-tg-text-secondary">
                  {fontSize}
                </span>
              </div>
              <input
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                step={1}
                value={fontSize}
                onChange={(event) => setFontSize(Number(event.target.value))}
                className="mt-2.5 w-full"
                style={{
                  backgroundImage: `linear-gradient(to right, var(--tg-blue) ${fontSizePercent}%, var(--tg-border) ${fontSizePercent}%)`,
                }}
                aria-label="Tamaño de fuente de los mensajes"
              />
            </div>
            <button
              type="button"
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
            >
              <WallpaperIcon className="h-4.5 w-4.5 text-tg-text-secondary" />
              <span className="text-sm text-tg-text">Fondo de chat</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Tema</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {themeOptions.map((option) => (
              <RadioRow
                key={option.id}
                label={option.label}
                checked={themeMode === option.id}
                onClick={() => setThemeMode(option.id)}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Formato de hora</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            {timeFormatOptions.map((option) => (
              <RadioRow
                key={option.id}
                label={option.label}
                checked={timeFormat === option.id}
                onClick={() => setTimeFormat(option.id)}
              />
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Teclado</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            <RadioRow
              label="Enviar con Enter"
              subtitle="Presiona Shift + Enter para salto de línea"
              checked={sendShortcut === "enter"}
              onClick={() => setSendShortcut("enter" as SendShortcut)}
            />
            <RadioRow
              label="Enviar con Ctrl+Enter"
              subtitle="Presiona Enter para salto de línea"
              checked={sendShortcut === "ctrl-enter"}
              onClick={() => setSendShortcut("ctrl-enter" as SendShortcut)}
            />
            <button
              type="button"
              onClick={toggleAutoTextReplacements}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
            >
              <Checkbox checked={autoTextReplacements} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-tg-text">
                  Reemplazos automáticos de texto
                </p>
                <p className="text-xs text-tg-text-secondary">
                  Convierte --, {"<<"} y {">>"} mientras escribes
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
