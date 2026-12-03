export interface AntiChamberDesktopBridge {
  isElectron: true;
  platform: string;
  versions: {
    electron: string;
    node: string;
    chrome: string;
  };
  pickDirectory: () => Promise<string | null>;
  openExternal: (url: string) => Promise<void>;
  showItemInFolder: (filePath: string) => Promise<void>;
}

declare global {
  interface Window {
    antiChamberDesktop?: AntiChamberDesktopBridge;
  }
}
