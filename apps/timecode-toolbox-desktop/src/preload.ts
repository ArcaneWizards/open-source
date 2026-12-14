import { contextBridge, ipcRenderer, webUtils } from 'electron';
import type {
  MediaSessionControl,
  MediaSessionHandler,
  NewWindowOptions,
} from '@arcanewizards/sigil/frontend' with { 'resolution-mode': 'require' };
import {
  IPC_CONFIRM_CLOSE,
  IPC_MEDIA_ACTION,
  IPC_MEDIA_UPDATE,
  IPC_OPEN_DEV_TOOLS,
  IPC_OPEN_URL,
  IPC_OPEN_WINDOW,
  IPC_SAVE_GENERATOR_AUDIO_FILE_PATH,
  IPC_WINDOW_CLOSE,
} from './constants';

let handler: MediaSessionHandler | null = null;

const mediaSession: MediaSessionControl = {
  setMetaData: (metadata) => {
    ipcRenderer.send(IPC_MEDIA_UPDATE, metadata);
  },
  setHandler: (h) => {
    handler = h;
  },
};

ipcRenderer.on(IPC_MEDIA_ACTION, (_, action) => {
  if (handler) {
    handler(action);
  }
});

const ELECTRON_API = {
  openUrl: (url: string) => ipcRenderer.send(IPC_OPEN_URL, url),
  openWindow: (url: string, options?: NewWindowOptions) =>
    ipcRenderer.send(IPC_OPEN_WINDOW, url, options),
  openDevTools: () => ipcRenderer.invoke(IPC_OPEN_DEV_TOOLS),
  confirmClose: (message: string) => {
    ipcRenderer.send(IPC_CONFIRM_CLOSE, message);
  },
  onCloseRequested: (callback: () => void) =>
    ipcRenderer.on(IPC_WINDOW_CLOSE, () => callback()),
  mediaSession,
  saveGeneratorAudioFilePath: (uuid: string, file: File) => {
    const path = webUtils.getPathForFile(file);
    ipcRenderer.send(IPC_SAVE_GENERATOR_AUDIO_FILE_PATH, { uuid, path });
  },
};

export type ElectronAPI = typeof ELECTRON_API;

contextBridge.exposeInMainWorld('electronAPI', ELECTRON_API);
