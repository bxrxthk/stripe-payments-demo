import '@testing-library/jest-dom/vitest'

// jsdom does not implement <dialog> modals yet.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
}
