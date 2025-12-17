/**
 * AIOS Components - Main Entry
 * Loads and exposes all shared components
 */

const Components = {
  Titlebar: window.TitlebarComponent,
  WindowControls: window.WindowControlsComponent,
  Modal: window.ModalComponent
};

window.Components = Components;
