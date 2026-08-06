"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookmarkIcon,
  ContactsIcon,
  MenuIcon,
  PersonIcon,
  SettingsIcon,
} from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";

interface UserMenuProps {
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenContacts: () => void;
}

function MenuItem({
  icon,
  label,
  hint,
  onClick,
  danger,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-tg-hover ${
        danger ? "text-red-500" : "text-tg-text"
      }`}
    >
      <span className={danger ? "text-red-500" : "text-tg-text-secondary"}>
        {icon}
      </span>
      <span className="flex-1">{label}</span>
      {hint && <span className="text-xs text-tg-muted">{hint}</span>}
    </button>
  );
}

export function UserMenu({
  onOpenProfile,
  onOpenSettings,
  onOpenContacts,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((state) => state.user);
  const selectChat = useChatStore((state) => state.selectChat);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const fullName = user ? `${user.nombre} ${user.apellido}` : "";
  const initials = user
    ? `${user.nombre[0] ?? ""}${user.apellido[0] ?? ""}`.toUpperCase()
    : "";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Menú"
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-tg-text-secondary transition-colors hover:bg-tg-hover"
      >
        <MenuIcon className="h-5.5 w-5.5" />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-20 mt-2 w-64 rounded-xl bg-tg-panel py-2 shadow-xl ring-1 ring-tg-border">
          {user && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenProfile();
              }}
              className="flex w-full items-center gap-3 border-b border-tg-border px-3.5 pb-3 text-left transition-colors hover:bg-tg-hover"
            >
              <Avatar
                chat={{
                  name: fullName,
                  avatarLabel: initials,
                  avatarColor: "from-sky-400 to-blue-500",
                }}
                avatarUrl={user.avatarUrl}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-tg-text">
                  {fullName}
                </p>
                <p className="truncate text-xs text-tg-text-secondary">
                  {user.rol} · {user.zona}
                </p>
              </div>
            </button>
          )}

          <div className="py-1">
            <MenuItem
              icon={<PersonIcon className="h-4.5 w-4.5" />}
              label="Mi perfil"
              onClick={() => {
                setOpen(false);
                onOpenProfile();
              }}
            />
            <MenuItem
              icon={<BookmarkIcon className="h-4.5 w-4.5" />}
              label="Mensajes guardados"
              onClick={() => {
                setOpen(false);
                selectChat("saved");
              }}
            />
            <MenuItem
              icon={<ContactsIcon className="h-4.5 w-4.5" />}
              label="Contactos"
              onClick={() => {
                setOpen(false);
                onOpenContacts();
              }}
            />
            <MenuItem
              icon={<SettingsIcon className="h-4.5 w-4.5" />}
              label="Ajustes"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
