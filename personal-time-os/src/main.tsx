import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./app/App.tsx";
import { openDatabase } from "./services/local_db/db.ts";
import { setActiveDb, useTimerStore } from "./features/timer/domain/timerStore.ts";
import { createTabSync } from "./core/utils/tabSync.ts";

const db = openDatabase();
setActiveDb(db);

createTabSync((message) => {
  void useTimerStore.getState().syncFromTab(message);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

void useTimerStore.getState().init();