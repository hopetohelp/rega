import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { App } from "./App";
import { applyTheme, savedTheme } from "./lib/theme";
import { applyA11y, loadA11y } from "./components/Kit";
import "./kit.css";

applyTheme(savedTheme());
applyA11y(loadA11y());
createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
