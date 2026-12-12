const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("breathbridge", {
  isDesktop: true,
  listCameras: () => ipcRenderer.invoke("bb:cameras"),
  checkReadiness: (opts) => ipcRenderer.invoke("bb:readiness", opts ?? {}),
  startLive: (opts) => ipcRenderer.invoke("bb:start", opts ?? {}),
  stopLive: () => ipcRenderer.invoke("bb:stop"),
  onEvent: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("bb:event", listener);
    return () => ipcRenderer.removeListener("bb:event", listener);
  },
});
