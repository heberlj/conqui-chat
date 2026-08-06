"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, DownloadIcon } from "@/components/icons";

export interface ImageLightboxData {
  url: string;
  name: string;
  senderName: string;
  time: string;
}

interface ImageLightboxProps {
  data: ImageLightboxData;
  onClose: () => void;
}

export function ImageLightbox({ data, onClose }: ImageLightboxProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/90"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de imagen"
    >
      <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">
            {data.senderName}
          </p>
          <p className="truncate text-xs text-white/60">Hoy, {data.time}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <a
            href={data.url}
            download={data.name}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Descargar imagen"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <DownloadIcon className="h-5 w-5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div
        className="flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-8"
        onClick={onClose}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.url}
          alt={data.name}
          onClick={(event) => event.stopPropagation()}
          className="max-h-[calc(100vh-5rem)] max-w-full cursor-default object-contain"
        />
      </div>
    </div>,
    document.body
  );
}
