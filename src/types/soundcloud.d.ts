// Minimale Typen für die SoundCloud-Widget-API (https://w.soundcloud.com/player/api.js)
// Quelle: https://developers.soundcloud.com/docs/api/html5-widget

declare namespace SC {
  type AudioEvent = { currentPosition: number; relativePosition: number; loadProgress: number };
  type Sound = { title: string; permalink_url: string; duration: number; user?: { username: string } };

  interface WidgetEvents {
    READY: string;
    PLAY: string;
    PAUSE: string;
    FINISH: string;
    SEEK: string;
    PLAY_PROGRESS: string;
    LOAD_PROGRESS: string;
    ERROR: string;
  }

  interface Widget {
    bind(event: string, listener: (e?: AudioEvent) => void): void;
    unbind(event: string): void;
    load(url: string, options?: Record<string, unknown> & { callback?: () => void }): void;
    play(): void;
    pause(): void;
    toggle(): void;
    seekTo(ms: number): void;
    next(): void;
    prev(): void;
    getCurrentSound(cb: (sound: Sound | null) => void): void;
    getPosition(cb: (ms: number) => void): void;
    isPaused(cb: (paused: boolean) => void): void;
  }

  interface WidgetFactory {
    (iframe: HTMLIFrameElement | string): Widget;
    Events: WidgetEvents;
  }

  const Widget: WidgetFactory;
}

interface Window {
  SC?: typeof SC;
}
