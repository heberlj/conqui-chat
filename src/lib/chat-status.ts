import type { Chat } from "@/types/chat";

/** Formatea profiles.last_seen_at en un texto tipo Telegram: "últ. vez
 * hace 5 min", "últ. vez hoy a las 14:30", "últ. vez ayer a las 09:15" o
 * "últ. vez el 03/08". */
export function formatLastSeen(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - date.getTime()) / 60000);

  if (diffMin < 1) return "últ. vez hace un momento";
  if (diffMin < 60) return `últ. vez hace ${diffMin} min`;

  const time = date.toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (date.toDateString() === now.toDateString()) {
    return `últ. vez hoy a las ${time}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `últ. vez ayer a las ${time}`;
  }

  const dateLabel = date.toLocaleDateString("es", {
    day: "2-digit",
    month: "2-digit",
  });
  return `últ. vez el ${dateLabel}`;
}

export function getChatStatusLabel(chat: Chat): string {
  if (chat.isSaved) return "Solo tú puedes ver esto";
  if (chat.isGroup) return `${chat.memberCount ?? 0} miembros`;
  if (chat.isTyping) return "escribiendo...";
  if (chat.online) return "en línea";
  if (chat.lastSeenAt) return formatLastSeen(chat.lastSeenAt);
  if (chat.username) return `@${chat.username}`;
  if (chat.rol) return chat.rol;
  return "";
}
