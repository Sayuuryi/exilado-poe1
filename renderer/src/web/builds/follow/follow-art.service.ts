import { Injectable, signal } from '@angular/core';

const names = (file: string): Promise<Record<string, string>> =>
  fetch('data/' + file)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { names?: Record<string, string> } | null) => j?.names ?? {})
    .catch(() => ({}));

// Item art for the equipment, from files inside the app (gem colour and art: FollowGemData).
@Injectable({ providedIn: 'root' })
export class FollowArtService {
  private readonly bases = signal<Record<string, string>>({});
  private started = false;

  load(): void {
    if (this.started) return;
    this.started = true;
    // Every PoE1 equipment base (base-icons.json, from poedb.tw PoE1) has its picture there.
    void names('base-icons.json').then((b) => this.bases.set(b));
  }

  itemIcon(name: string, base: string): string {
    const b = this.bases();
    return b[name.toLowerCase()] ?? b[base.toLowerCase()] ?? '';
  }
}
