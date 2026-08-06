"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useAuthStore } from "@/store/auth-store";
import { LoginForm } from "@/components/auth/login-form";
import { ConquiChatApp } from "@/components/conqui-chat-app";

function Splash() {
  return (
    <div className="flex h-dvh w-full items-center justify-center bg-tg-chat">
      <Image
        src="/logo.png"
        alt="ConquiChat"
        width={72}
        height={72}
        className="animate-pulse"
        priority
      />
    </div>
  );
}

export function AppGate() {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const initialize = useAuthStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  if (!isInitialized) {
    return <Splash />;
  }

  return isAuthenticated ? <ConquiChatApp /> : <LoginForm />;
}
