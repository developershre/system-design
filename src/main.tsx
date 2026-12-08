import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import SystemDesign from "@/features/index";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SystemDesign />
  </StrictMode>,
);
