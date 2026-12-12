import { createFileRoute } from "@tanstack/react-router";
import { NefasTide } from "@/components/breathbridge/breath-bridge";

export const Route = createFileRoute("/")({
  component: NefasTide,
});
