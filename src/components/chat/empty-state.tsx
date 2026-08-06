import Image from "next/image";

export function EmptyState() {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-5 bg-tg-chat px-6 text-center">
      <Image
        src="/logo.png"
        alt="ConquiChat"
        width={112}
        height={112}
        className="drop-shadow-lg"
        priority
      />
      <div>
        <h2 className="text-xl font-medium text-tg-text">ConquiChat</h2>
        <p className="mt-1 max-w-xs text-sm text-tg-text-secondary">
          Selecciona un chat de la lista para comenzar a enviar mensajes
        </p>
      </div>
    </div>
  );
}
