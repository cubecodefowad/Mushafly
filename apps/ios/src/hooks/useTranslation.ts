import { useEffect, useState } from "react";
import { loadTranslation, type TranslatedVerses } from "@/data/translations";

type State = {
  verses: TranslatedVerses | null;
  status: "idle" | "loading" | "ready" | "error";
};

/**
 * Loads the selected dataset for one surah. English resolves from the bundled
 * surah record; other datasets are extracted/read from local storage.
 */
export function useTranslation(surahNumber: number, languageCode: string): State {
  const [state, setState] = useState<State>({ verses: null, status: "idle" });

  useEffect(() => {
    let cancelled = false;
    setState({ verses: null, status: "loading" });
    loadTranslation(languageCode, surahNumber)
      .then((verses) => {
        if (!cancelled) setState({ verses, status: "ready" });
      })
      .catch(() => {
        if (!cancelled) setState({ verses: null, status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [surahNumber, languageCode]);

  return state;
}
