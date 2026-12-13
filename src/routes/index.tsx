import { createFileRoute } from "@tanstack/react-router";
import { NefasTide } from "@/components/nefastide/nefas-tide";

export const Route = createFileRoute("/")({
  component: NefasTide,
});
