"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  AtIcon,
  BellIcon,
  CloseIcon,
  ContactsIcon,
  PersonIcon,
  VerifiedIcon,
} from "@/components/icons";
import { useChatStore } from "@/store/chat-store";
import { getChatStatusLabel } from "@/lib/chat-status";
import type { Chat } from "@/types/chat";

const TABS = ["Multimedia", "Archivos", "Enlaces", "Música", "GIF", "Voz"] as const;

const EMPTY_MESSAGES: Record<(typeof TABS)[number], string> = {
  Multimedia: "No hay fotos ni videos compartidos todavía",
  Archivos: "No hay archivos compartidos todavía",
  Enlaces: "No hay enlaces compartidos todavía",
  Música: "No hay música compartida todavía",
  GIF: "No hay GIFs compartidos todavía",
  Voz: "No hay mensajes de voz todavía",
};

interface UserInfoPanelProps {
  chat: Chat;
  onClose: () => void;
}

export function UserInfoPanel({ chat, onClose }: UserInfoPanelProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Multimedia");
  const mutedOverrides = useChatStore((state) => state.mutedOverrides);
  const toggleMute = useChatStore((state) => state.toggleMute);
  const membersByChat = useChatStore((state) => state.membersByChat);
  const loadMembersForChat = useChatStore((state) => state.loadMembersForChat);

  const isMuted = mutedOverrides[chat.id] ?? chat.isMuted ?? false;
  const members = membersByChat[chat.id] ?? [];
  const status = getChatStatusLabel({
    ...chat,
    memberCount:
      members.length > 0 ? members.length : (chat.memberCount ?? 0),
  });

  useEffect(() => {
    if (chat.isGroup) loadMembersForChat(chat.id);
  }, [chat.id, chat.isGroup, loadMembersForChat]);

  return (
    <div className="flex h-full w-full flex-col bg-tg-panel">
      <header className="flex items-center gap-3 border-b border-tg-border px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        <h2 className="text-base font-semibold text-tg-text">Información</h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col items-center gap-2 px-6 py-6 text-center">
          <Avatar
            chat={chat}
            size="xl"
            avatarUrl={chat.avatarUrl}
            online={chat.online}
          />
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="text-lg font-semibold text-tg-text">
                {chat.name}
              </span>
              {chat.isVerified && <VerifiedIcon className="h-4.5 w-4.5" />}
            </div>
            <p className="mt-0.5 text-sm text-tg-text-secondary">{status}</p>
          </div>
        </div>

        <div className="mx-4 flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          {chat.username && (
            <div className="flex items-center gap-3 px-3.5 py-3">
              <AtIcon className="h-4.5 w-4.5 shrink-0 text-tg-text-secondary" />
              <div className="min-w-0">
                <p className="truncate text-sm text-tg-text">
                  @{chat.username}
                </p>
                <p className="text-xs text-tg-text-secondary">Usuario</p>
              </div>
            </div>
          )}
          {chat.rol && (
            <div className="flex items-center gap-3 px-3.5 py-3">
              <PersonIcon className="h-4.5 w-4.5 shrink-0 text-tg-text-secondary" />
              <div className="min-w-0">
                <p className="truncate text-sm text-tg-text">{chat.rol}</p>
                <p className="text-xs text-tg-text-secondary">Rol</p>
              </div>
            </div>
          )}
          {chat.isGroup && (
            <div className="flex items-center gap-3 px-3.5 py-3">
              <ContactsIcon className="h-4.5 w-4.5 shrink-0 text-tg-text-secondary" />
              <p className="text-sm text-tg-text">
                {members.length > 0
                  ? members.length
                  : (chat.memberCount ?? 0)}{" "}
                {members.length === 1 ? "miembro" : "miembros"}
              </p>
            </div>
          )}
          <div className="flex items-center gap-3 px-3.5 py-3">
            <BellIcon className="h-4.5 w-4.5 shrink-0 text-tg-text-secondary" />
            <p className="flex-1 text-sm text-tg-text">Notificaciones</p>
            <Switch
              checked={!isMuted}
              onChange={() => toggleMute(chat.id)}
              ariaLabel="Notificaciones"
            />
          </div>
        </div>

        {chat.isGroup && members.length > 0 && (
          <div className="mt-4 px-4">
            <p className="mb-1 px-1 text-xs font-medium text-tg-text-secondary">
              {members.length}{" "}
              {members.length === 1 ? "miembro" : "miembros"}
            </p>
            <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 px-3.5 py-2.5"
                >
                  <Avatar
                    chat={{
                      name: member.name,
                      avatarLabel: member.avatarLabel,
                      avatarColor: member.avatarColor,
                    }}
                    avatarUrl={member.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-tg-text">
                      {member.name}
                    </p>
                    {(member.username || member.rol) && (
                      <p className="truncate text-xs text-tg-text-secondary">
                        {member.username ? `@${member.username}` : member.rol}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4">
          <div className="flex justify-between gap-1 overflow-x-auto px-3 pb-3">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`shrink-0 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  tab === item
                    ? "bg-tg-blue text-white"
                    : "bg-tg-input text-tg-text-secondary hover:bg-tg-hover"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="border-t border-tg-border px-6 py-10 text-center text-sm text-tg-muted">
            {EMPTY_MESSAGES[tab]}
          </p>
        </div>
      </div>
    </div>
  );
}
