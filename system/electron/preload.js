/**
 * AIOS Electron Preload Script
 * Exposes safe APIs to renderer process
 */

const { contextBridge, ipcRenderer } = require('electron');

// Expose AIOS APIs to the renderer
contextBridge.exposeInMainWorld('aios', {
  // Auth controls
  auth: {
    setSession: (data) => ipcRenderer.invoke('auth:setSession', data),
    getSession: () => ipcRenderer.invoke('auth:getSession'),
    clearSession: () => ipcRenderer.invoke('auth:clearSession'),
    isAuthenticated: () => ipcRenderer.invoke('auth:isAuthenticated'),
    goToDesktop: () => ipcRenderer.invoke('auth:goToDesktop'),
    goToAuth: () => ipcRenderer.invoke('auth:goToAuth'),
    goToLock: () => ipcRenderer.invoke('auth:goToLock')
  },

  // Browser controls
  browser: {
    open: (url) => ipcRenderer.invoke('browser:open', url),
    close: () => ipcRenderer.invoke('browser:close'),
    navigate: (url) => ipcRenderer.invoke('browser:navigate', url),
    getCookies: (url) => ipcRenderer.invoke('browser:getCookies', url),
    getSession: () => ipcRenderer.invoke('browser:getSession')
  },

  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized')
  },

  // System controls (restart/shutdown)
  system: {
    restart: () => ipcRenderer.invoke('system:restart'),
    shutdown: () => ipcRenderer.invoke('system:shutdown')
  },

  // Platform info
  platform: process.platform,
  isElectron: true
});

console.log('[AIOS] Preload script loaded');
