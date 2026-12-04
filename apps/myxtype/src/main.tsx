import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import "@myx/ui/styles.css";
import "./styles/typing-tokens.css";
import App from "./app/App.tsx";
import { makeStore } from "./store/store.ts";

const store = makeStore();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
