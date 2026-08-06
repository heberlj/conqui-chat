import Image from "next/image";
import { BookmarkIcon } from "@/components/icons";
import type { Chat } from "@/types/chat";

interface AvatarProps {
  chat: Pick<Chat, "avatarLabel" | "avatarColor" | "isSaved" | "name">;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
  avatarUrl?: string;
}

const sizeClasses: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "h-10 w-10 text-sm",
  md: "h-12 w-12 text-base",
  lg: "h-16 w-16 text-xl",
  xl: "h-24 w-24 text-3xl",
};

export function Avatar({ chat, size = "md", online, avatarUrl }: AvatarProps) {
  const isOfficialAccount = chat.name === "ConquiChat";

  return (
    <div className="relative shrink-0">
      {avatarUrl ? (
        <div
          className={`relative overflow-hidden rounded-full bg-tg-input ${sizeClasses[size]}`}
        >
          <Image
            src={avatarUrl}
            alt={chat.name}
            fill
            unoptimized
            className="object-cover"
          />
        </div>
      ) : isOfficialAccount ? (
        <div
          className={`relative overflow-hidden rounded-full bg-white ${sizeClasses[size]}`}
        >
          <Image src="/logo.png" alt="ConquiChat" fill className="object-cover" />
        </div>
      ) : (
        <div
          className={`flex items-center justify-center rounded-full bg-gradient-to-br ${chat.avatarColor} font-medium text-white select-none ${sizeClasses[size]}`}
        >
          {chat.isSaved ? (
            <BookmarkIcon className="h-1/2 w-1/2" />
          ) : (
            <span>{chat.avatarLabel}</span>
          )}
        </div>
      )}
      {online && (
        <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-tg-panel bg-emerald-500" />
      )}
    </div>
  );
}
