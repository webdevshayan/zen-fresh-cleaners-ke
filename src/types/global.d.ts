declare global {
  interface Window {
    zenFreshTrack?: (event: string, meta?: Record<string, unknown>) => void;
  }
}

export {};
