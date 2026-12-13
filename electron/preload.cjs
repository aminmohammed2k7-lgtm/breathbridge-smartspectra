const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("nefastide", {
  isDesktop: true,
  listCameras: () => ipcRenderer.invoke("nefastide:cameras"),
  checkReadiness: (opts) => ipcRenderer.invoke("nefastide:readiness", opts ?? {}),
  startLive: (opts) => ipcRenderer.invoke("nefastide:start", opts ?? {}),
  stopLive: () => ipcRenderer.invoke("nefastide:stop"),
  keyStatus: () => ipcRenderer.invoke("nefastide:key-status"),
  saveKey: (opts) => ipcRenderer.invoke("nefastide:save-key", opts ?? {}),
  clearKey: () => ipcRenderer.invoke("nefastide:clear-key"),
  setPreview: (enabled) => ipcRenderer.invoke("nefastide:preview", { enabled: Boolean(enabled) }),
  onEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("nefastide:event", listener);
    return () => ipcRenderer.removeListener("nefastide:event", listener);
  },
});
