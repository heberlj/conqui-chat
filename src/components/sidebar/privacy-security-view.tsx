"use client";

import { useState } from "react";
import { BackIcon, BlockIcon, LockIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Radio } from "@/components/ui/radio";
import { useChatStore } from "@/store/chat-store";
import {
  usePrivacySettingsStore,
  type PrivacyKey,
  type PrivacyVisibility,
} from "@/store/privacy-settings-store";

interface PrivacySecurityViewProps {
  onBack: () => void;
}

const VISIBILITY_LABELS: Record<PrivacyVisibility, string> = {
  everybody: "Todos",
  contacts: "Mis contactos",
  nobody: "Nadie",
};

const VISIBILITY_OPTIONS: { id: PrivacyVisibility; label: string }[] = [
  { id: "everybody", label: "Todos" },
  { id: "contacts", label: "Mis contactos" },
  { id: "nobody", label: "Nadie" },
];

const PRIVACY_ROWS: { id: PrivacyKey; label: string }[] = [
  { id: "phoneNumber", label: "¿Quién puede ver mi número de teléfono?" },
  { id: "lastSeen", label: "¿Quién puede ver mi última conexión?" },
  { id: "profilePhotos", label: "¿Quién puede ver mis fotos de perfil?" },
  { id: "bio", label: "Biografía" },
  { id: "birthday", label: "Cumpleaños" },
  {
    id: "forwardedMessagesLink",
    label:
      "¿Quién puede añadir un enlace a mi cuenta al reenviar mis mensajes?",
  },
  { id: "calls", label: "¿Quién puede llamarme?" },
  {
    id: "voiceVideoMessages",
    label: "¿Quién puede enviarme mensajes de voz o video?",
  },
  { id: "messages", label: "¿Quién puede enviarme mensajes?" },
  { id: "addMe", label: "¿Quién puede agregarme?" },
];

function ChevronRow({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm text-tg-text">{label}</p>
        <p className="text-xs text-tg-text-secondary">{value}</p>
      </div>
      <BackIcon className="h-4 w-4 shrink-0 rotate-180 text-tg-text-secondary" />
    </button>
  );
}

export function PrivacySecurityView({ onBack }: PrivacySecurityViewProps) {
  const [subview, setSubview] = useState<"main" | "blocked" | PrivacyKey>(
    "main"
  );

  const blockedUsers = useChatStore((state) => state.blockedUsers);
  const unblockUser = useChatStore((state) => state.unblockUser);
  const passcodeLockEnabled = usePrivacySettingsStore(
    (state) => state.passcodeLockEnabled
  );
  const togglePasscodeLock = usePrivacySettingsStore(
    (state) => state.togglePasscodeLock
  );
  const privacyValues = usePrivacySettingsStore((state) => state);
  const setPrivacy = usePrivacySettingsStore((state) => state.setPrivacy);

  const blockedChats = blockedUsers;

  if (subview === "blocked") {
    return (
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-tg-border px-4 py-3">
          <button
            type="button"
            onClick={() => setSubview("main")}
            aria-label="Volver"
            className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
          >
            <BackIcon className="h-5 w-5" />
          </button>
          <h2 className="flex-1 text-lg font-semibold text-tg-text">
            Usuarios bloqueados
          </h2>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {blockedChats.length === 0 ? (
            <p className="px-1 text-sm text-tg-text-secondary">
              No tienes usuarios bloqueados.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
              {blockedChats.map((user) => (
                <div
                  key={user.id}
                  className="flex w-full items-center gap-3 px-3.5 py-3"
                >
                  <Avatar chat={user} size="sm" avatarUrl={user.avatarUrl} />
                  <span className="min-w-0 flex-1 truncate text-sm text-tg-text">
                    {user.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => void unblockUser(user.id)}
                    className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-tg-blue transition-colors hover:bg-tg-hover"
                  >
                    Desbloquear
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (subview !== "main") {
    const row = PRIVACY_ROWS.find((item) => item.id === subview);
    if (row) {
      return (
        <div className="flex h-full flex-col">
          <header className="flex items-center gap-3 border-b border-tg-border px-4 py-3">
            <button
              type="button"
              onClick={() => setSubview("main")}
              aria-label="Volver"
              className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
            >
              <BackIcon className="h-5 w-5" />
            </button>
            <h2 className="flex-1 truncate text-lg font-semibold text-tg-text">
              {row.label}
            </h2>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
              {VISIBILITY_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPrivacy(row.id, option.id)}
                  className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
                >
                  <Radio checked={privacyValues[row.id] === option.id} />
                  <span className="text-sm text-tg-text">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }
  }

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
          Privacidad y seguridad
        </h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          <button
            type="button"
            onClick={() => setSubview("blocked")}
            className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tg-blue/10 text-tg-blue">
              <BlockIcon className="h-4.5 w-4.5" />
            </span>
            <span className="flex-1 text-sm text-tg-text">
              Usuarios bloqueados
            </span>
            <span className="text-sm text-tg-text-secondary">
              {blockedChats.length}
            </span>
          </button>
          <button
            type="button"
            onClick={togglePasscodeLock}
            className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tg-blue/10 text-tg-blue">
              <LockIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-tg-text">Bloqueo con código</p>
              <p className="text-xs text-tg-text-secondary">
                {passcodeLockEnabled ? "Habilitado" : "Deshabilitado"}
              </p>
            </div>
          </button>
        </div>

        <p className="mt-4 px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
          Privacidad
        </p>
        <div className="mt-1.5 flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          {PRIVACY_ROWS.map((row) => (
            <ChevronRow
              key={row.id}
              label={row.label}
              value={VISIBILITY_LABELS[privacyValues[row.id]]}
              onClick={() => setSubview(row.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
