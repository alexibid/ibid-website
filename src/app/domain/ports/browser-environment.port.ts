export interface BrowserEnvironmentPort {
  viewportWidth(): number;
  isDesktop(): boolean;
  subscribeViewportResize(listener: () => void): () => void;
  prefersReducedMotion(): boolean;
  fontsLoaded(): boolean;
  whenFontsLoaded(): Promise<void>;
  readTurnDurationMs(fallbackMs: number): number;
  devicePixelRatio(): number;
  openInNewTab(url: string): void;
  isOnline(): boolean;
  subscribeOnlineChange(listener: () => void): () => void;
  whenPageIdle(task: () => void): void;
  runInBrowser(task: () => void): void;
  runOnServer(task: () => void): void;
}
