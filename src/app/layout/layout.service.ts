import { Service, signal } from '@angular/core';

/** UI chrome state shared by the shell, sidebar, top bar and command palette. */
@Service()
export class LayoutService {
  readonly sidebarOpen = signal(false);
  readonly paletteOpen = signal(false);

  openPalette(): void {
    this.paletteOpen.set(true);
  }

  closePalette(): void {
    this.paletteOpen.set(false);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }
}
