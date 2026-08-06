"use client";

import type { ReactNode } from "react";
import { BackIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { useNotificationSettingsStore } from "@/store/notification-settings-store";

interface NotificationsViewProps {
  onBack: () => void;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
      {children}
    </p>
  );
}

function NotificationRow({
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
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-tg-text">{label}</p>
        <p className="text-xs text-tg-text-secondary">
          {checked ? "Activado" : "Desactivado"}
        </p>
      </div>
    </button>
  );
}

export function NotificationsView({ onBack }: NotificationsViewProps) {
  const privateChatsEnabled = useNotificationSettingsStore(
    (state) => state.privateChatsEnabled
  );
  const privateChatsPreview = useNotificationSettingsStore(
    (state) => state.privateChatsPreview
  );
  const groupsEnabled = useNotificationSettingsStore(
    (state) => state.groupsEnabled
  );
  const groupsPreview = useNotificationSettingsStore(
    (state) => state.groupsPreview
  );
  const togglePrivateChatsEnabled = useNotificationSettingsStore(
    (state) => state.togglePrivateChatsEnabled
  );
  const togglePrivateChatsPreview = useNotificationSettingsStore(
    (state) => state.togglePrivateChatsPreview
  );
  const toggleGroupsEnabled = useNotificationSettingsStore(
    (state) => state.toggleGroupsEnabled
  );
  const toggleGroupsPreview = useNotificationSettingsStore(
    (state) => state.toggleGroupsPreview
  );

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
          Notificaciones
        </h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col gap-1.5">
          <SectionLabel>Chats privados</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            <NotificationRow
              label="Notificaciones de chats privados"
              checked={privateChatsEnabled}
              onClick={togglePrivateChatsEnabled}
            />
            <NotificationRow
              label="Vista previa de mensajes"
              checked={privateChatsPreview}
              onClick={togglePrivateChatsPreview}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <SectionLabel>Grupos</SectionLabel>
          <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
            <NotificationRow
              label="Notificaciones de grupos"
              checked={groupsEnabled}
              onClick={toggleGroupsEnabled}
            />
            <NotificationRow
              label="Vista previa de mensajes"
              checked={groupsPreview}
              onClick={toggleGroupsPreview}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
