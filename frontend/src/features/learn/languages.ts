import { useState } from "react";
import { readSetting, saveSetting } from "@/lib/settings";

// The codes are the ones in backend/app/services/lesson_service.py.
export const LANGUAGES = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["hinglish", "Hinglish"],
  ["bn", "বাংলা"],
  ["mr", "मराठी"],
  ["ta", "தமிழ்"],
  ["te", "తెలుగు"],
  ["es", "Español"],
  ["fr", "Français"],
  ["de", "Deutsch"],
];

const KEY = "explain-language";
const CODES = LANGUAGES.map(([code]) => code); // English comes first, so it is the default

/** The language of the lessons, remembered in this browser. */
export function useLanguage() {
  const [language, setLanguage] = useState(() => readSetting(KEY, CODES));
  function change(code: string) {
    setLanguage(code);
    saveSetting(KEY, code);
  }
  return [language, change] as const;
}
