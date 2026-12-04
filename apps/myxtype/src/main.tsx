import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@myx/ui/styles.css";
import "./styles/typing-tokens.css";
import App from "./app/App.tsx";
import { AppProvider } from "./app/appContext.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);
