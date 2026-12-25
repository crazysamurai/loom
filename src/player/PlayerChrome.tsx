import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type FitMode = "original" | "fill";

type PlayerChromeValue = {
  fullscreen: boolean;
  fitMode: FitMode;
  enterFullscreen: () => void;
  exitFullscreen: () => void;
  setFitMode: (mode: FitMode) => void;
};

const PlayerChromeContext = createContext<PlayerChromeValue | null>(null);

export function PlayerChromeProvider({ children }: { children: ReactNode }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [fitMode, setFitModeState] = useState<FitMode>("original");

  const enterFullscreen = useCallback(() => {
    setFitModeState("original");
    setFullscreen(true);
  }, []);

  const exitFullscreen = useCallback(() => {
    setFullscreen(false);
    setFitModeState("original");
  }, []);

  const setFitMode = useCallback((mode: FitMode) => {
    setFitModeState(mode);
  }, []);

  const value = useMemo(
    () => ({
      fullscreen,
      fitMode,
      enterFullscreen,
      exitFullscreen,
      setFitMode,
    }),
    [enterFullscreen, exitFullscreen, fitMode, fullscreen, setFitMode],
  );

  return (
    <PlayerChromeContext.Provider value={value}>
      {children}
    </PlayerChromeContext.Provider>
  );
}

export function usePlayerChrome() {
  const value = useContext(PlayerChromeContext);
  if (!value) {
    throw new Error("usePlayerChrome must be used inside PlayerChromeProvider");
  }
  return value;
}
