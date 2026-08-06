export type MessageStatus = "sent" | "delivered" | "read";

export type MessageAttachmentType = "image" | "file";

export interface MessageAttachment {
  url: string;
  type: MessageAttachmentType;
  name: string;
  size?: number;
  mime?: string;
}

export interface Message {
  id: string;
  chatId: string;
  /** "me" for outgoing messages, otherwise the sender's display name */
  senderId: string;
  text: string;
  time: string;
  status?: MessageStatus;
  /** Timestamp ISO real (created_at de Supabase), usado para calcular
   *  el estado de entrega/lectura comparándolo con los recibos de los
   *  demás miembros del chat. */
  createdAt?: string;
  /** Foto o archivo adjunto al mensaje (Supabase Storage). */
  attachment?: MessageAttachment;
}

export interface Chat {
  id: string;
  name: string;
  avatarLabel: string;
  avatarColor: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount?: number;
  online?: boolean;
  isGroup?: boolean;
  isSaved?: boolean;
  isVerified?: boolean;
  isMuted?: boolean;
  isPinned?: boolean;
  isTyping?: boolean;
  lastMessageStatus?: MessageStatus;
  subtitle?: string;
  phone?: string;
  username?: string;
  rol?: string;
  /** Marca este chat como el grupo global de una asociación (ej. "ACD"). */
  associationCode?: string;
  memberCount?: number;
  /** Foto de perfil real (Supabase Storage) para chats con usuarios reales. */
  avatarUrl?: string;
  /** id del usuario real (Supabase) al otro lado de un chat directo. */
  contactUserId?: string;
  /** Última vez que el contacto estuvo activo (ISO), si no está en línea. */
  lastSeenAt?: string;
}
