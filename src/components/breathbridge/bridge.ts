export type BridgeEvent =
  | { type: "validation"; code: string | number; timestampUs: number; hint: string }
  | { type: "readiness"; verdict: string }
  | { type: "metrics"; frame: unknown; timestampUs: number }
  | { type: "signal-rate"; hz: number | null; low: boolean }
  | { type: "status"; status: string }
  | { type: "preview"; dataUrl: string }
  | { type: "stopped" };

export type DesktopBridge = {
  isDesktop: true;
  listCameras: () => Promise<{
    ok: boolean;
    cameras: { id: string; name: string | null }[];
    message?: string;
  }>;
  checkReadiness: (opts: { apiKey?: string; breathingOnly?: boolean }) => Promise<{
    ok: boolean;
    verdict: string;
    message?: string;
  }>;
  startLive: (opts: { apiKey?: string; cameraId?: string; breathingOnly?: boolean }) => Promise<{
    ok: boolean;
    message?: string;
  }>;
  stopLive: () => Promise<{ ok: boolean }>;
  onEvent: (cb: (event: BridgeEvent) => void) => () => void;
};

declare global {
  interface Window {
    breathbridge?: DesktopBridge;
  }
}
