"use client";

import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import {
  BackIcon,
  BellIcon,
  DatabaseIcon,
  LockIcon,
  LogoutIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  TranslateIcon,
} from "@/components/icons";
import { useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";
import {
  LANGUAGE_LABELS,
  useLanguageSettingsStore,
} from "@/store/language-settings-store";

interface SettingsViewProps {
  onBack: () => void;
  onOpenProfile: () => void;
  onOpenNotifications: () => void;
  onOpenGeneral: () => void;
  onOpenDataStorage: () => void;
  onOpenPrivacy: () => void;
  onOpenLanguage: () => void;
}

function SettingsRow({
  icon,
  label,
  hint,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          danger ? "bg-red-500/10 text-red-500" : "bg-tg-blue/10 text-tg-blue"
        }`}
      >
        {icon}
      </span>
      <span
        className={`flex-1 text-sm ${danger ? "font-medium text-red-500" : "text-tg-text"}`}
      >
        {label}
      </span>
      {hint && <span className="text-sm text-tg-text-secondary">{hint}</span>}
    </button>
  );
}

export function SettingsView({
  onBack,
  onOpenProfile,
  onOpenNotifications,
  onOpenGeneral,
  onOpenDataStorage,
  onOpenPrivacy,
  onOpenLanguage,
}: SettingsViewProps) {
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const interfaceLanguage = useLanguageSettingsStore(
    (state) => state.interfaceLanguage
  );

  const fullName = user ? `${user.nombre} ${user.apellido}` : "";
  const initials = user
    ? `${user.nombre[0] ?? ""}${user.apellido[0] ?? ""}`.toUpperCase()
    : "";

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
        <h2 className="flex-1 text-lg font-semibold text-tg-text">Ajustes</h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {user && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="mb-4 flex w-full items-center gap-3 rounded-xl bg-tg-input p-3.5 text-left transition-colors hover:bg-tg-hover"
          >
            <Avatar
              chat={{
                name: fullName,
                avatarLabel: initials,
                avatarColor: "from-sky-400 to-blue-500",
              }}
              avatarUrl={user.avatarUrl}
              size="lg"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-tg-text">
                {fullName}
              </p>
              <p className="truncate text-sm text-tg-text-secondary">
                {user.username ? `@${user.username}` : `${user.rol} · ${user.zona}`}
              </p>
            </div>
          </button>
        )}

        <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          <SettingsRow
            icon={<SettingsIcon className="h-4.5 w-4.5" />}
            label="Ajustes generales"
            onClick={onOpenGeneral}
          />
          <SettingsRow
            icon={<BellIcon className="h-4.5 w-4.5" />}
            label="Notificaciones"
            onClick={onOpenNotifications}
          />
          <SettingsRow
            icon={<DatabaseIcon className="h-4.5 w-4.5" />}
            label="Datos y almacenamiento"
            onClick={onOpenDataStorage}
          />
          <SettingsRow
            icon={<LockIcon className="h-4.5 w-4.5" />}
            label="Privacidad y seguridad"
            onClick={onOpenPrivacy}
          />
          <SettingsRow
            icon={<TranslateIcon className="h-4.5 w-4.5" />}
            label="Idioma"
            hint={LANGUAGE_LABELS[interfaceLanguage].native}
            onClick={onOpenLanguage}
          />
        </div>

        <div className="mt-4 flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          <SettingsRow
            icon={
              theme === "dark" ? (
                <SunIcon className="h-4.5 w-4.5" />
              ) : (
                <MoonIcon className="h-4.5 w-4.5" />
              )
            }
            label="Apariencia"
            hint={theme === "dark" ? "Oscuro" : "Claro"}
            onClick={toggleTheme}
          />
          <SettingsRow
            icon={<LogoutIcon className="h-4.5 w-4.5" />}
            label="Cerrar sesión"
            onClick={signOut}
            danger
          />
        </div>
      </div>
    </div>
  );
}
