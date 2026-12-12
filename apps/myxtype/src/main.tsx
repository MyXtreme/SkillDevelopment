// Global tokens, themes and base styles load before any component CSS.
import "@myx/ui/styles.css";
import "./styles/typing-tokens.css";
import { mountMyxApp } from "@myx/shell";
import App from "./app/App.tsx";
import { makeStore } from "./store/store.ts";

mountMyxApp(makeStore(), <App />);
