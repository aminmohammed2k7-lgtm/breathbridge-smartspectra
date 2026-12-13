import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NefasTide } from "@/components/nefastide/nefas-tide";
import "@/styles.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <NefasTide hosted />
    </StrictMode>,
  );
}
