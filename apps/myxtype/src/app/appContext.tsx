import { useState, useContext, createContext, type ReactNode } from "react";

export type Theme = "iron-gall-old" | "iron-gall" | "type-writer" | "dark";
export type LayoutMode = "normal" | "focused";

export type AppStateType = {
  theme: Theme;
  layoutMode: LayoutMode;
};

export type AppActionType = {
  changeTheme: (theme: Theme) => void;
  changeLayoutMode: (layoutMode: LayoutMode) => void;
};

interface AppContextType {
  app: AppStateType;
  action: AppActionType;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [app, setApp] = useState<AppStateType>({
    theme: "iron-gall-old",
    layoutMode: "normal",
  });

  const changeTheme = (newTheme: Theme) => {
    setApp((prev) => ({ ...prev, theme: newTheme }));
  };

  const changeLayoutMode = (newLayoutMode: LayoutMode) => {
    setApp((prev) => ({ ...prev, layoutMode: newLayoutMode }));
  };

  const action = {
    changeTheme,
    changeLayoutMode,
  };

  return <AppContext value={{ app, action }}>{children}</AppContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within a AppProvider");
  }
  return context;
}
