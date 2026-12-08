import { Injectable, signal } from '@angular/core';

// Local game icons (npm run icons): check here before using an internet image.
@Injectable({ providedIn: 'root' })
export class IconsService {
  private readonly map = signal<Record<string, string>>({});
  private started: Promise<void> | null = null;

  load(): Promise<void> {
    // icons.json = poe.ninja (PoE1); icons-extra.json = room for what poe.ninja does not list (empty in PoE1: it lists everything we use).
    let failed = false;
    const names = (file: string): Promise<Record<string, string>> =>
      fetch('data/' + file)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: { names?: Record<string, string> }) => j.names ?? (j as Record<string, string>))
        .catch(() => ((failed = true), {}));
    // A failed load is tried again on the next call (otherwise the app used internet icons until it restarted).
    this.started ??= Promise.all([names('icons.json'), names('icons-extra.json')]).then(([a, b]) => {
      this.map.set({ ...b, ...a });
      if (failed) this.started = null;
    });
    return this.started;
  }

  // '' if the app does not have it yet (then use the internet address).
  get(name: string): string {
    return this.map()[name.toLowerCase()] ?? '';
  }
}
