"use client";

import { BackIcon, LockIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Radio } from "@/components/ui/radio";
import {
  LANGUAGE_LABELS,
  useLanguageSettingsStore,
  type InterfaceLanguage,
} from "@/store/language-settings-store";

interface LanguageViewProps {
  onBack: () => void;
}

const LANGUAGES: InterfaceLanguage[] = ["en", "es", "fr"];

export function LanguageView({ onBack }: LanguageViewProps) {
  const interfaceLanguage = useLanguageSettingsStore(
    (state) => state.interfaceLanguage
  );
  const setInterfaceLanguage = useLanguageSettingsStore(
    (state) => state.setInterfaceLanguage
  );
  const showTranslateButton = useLanguageSettingsStore(
    (state) => state.showTranslateButton
  );
  const toggleShowTranslateButton = useLanguageSettingsStore(
    (state) => state.toggleShowTranslateButton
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
        <h2 className="flex-1 text-lg font-semibold text-tg-text">Idioma</h2>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          <button
            type="button"
            onClick={toggleShowTranslateButton}
            className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
          >
            <Checkbox checked={showTranslateButton} />
            <span className="text-sm text-tg-text">
              Mostrar botón &quot;Traducir&quot;
            </span>
          </button>
          <div className="flex w-full cursor-not-allowed items-center gap-3 px-3.5 py-3 text-left opacity-50">
            <Checkbox checked={false} />
            <span className="flex-1 text-sm text-tg-text-secondary">
              Traducir chats enteros
            </span>
            <LockIcon className="h-4 w-4 shrink-0 text-tg-text-secondary" />
          </div>
        </div>
        <p className="mt-2 px-1 text-sm text-tg-blue">
          El botón &quot;Traducir&quot; aparecerá en el menú contextual de los
          mensajes de texto.
        </p>

        <p className="mt-4 px-1 text-xs font-medium tracking-wide text-tg-text-secondary uppercase">
          Idioma de la interfaz
        </p>
        <div className="mt-1.5 flex flex-col divide-y divide-tg-border overflow-hidden rounded-xl bg-tg-input">
          {LANGUAGES.map((language) => {
            const labels = LANGUAGE_LABELS[language];
            return (
              <button
                key={language}
                type="button"
                onClick={() => setInterfaceLanguage(language)}
                className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-tg-hover"
              >
                <Radio checked={interfaceLanguage === language} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-tg-text">
                    {labels.native}
                  </p>
                  <p className="text-xs text-tg-text-secondary">
                    {labels.english}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
