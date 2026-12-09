import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { resetSharedStorageAdapter } from '../adapters';

// jsdom implements <dialog> without the modal API: open/close by attribute is enough for tests.
if (typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}

// jsdom has no PointerEvent: without it fireEvent.pointer* loses clientX/pointerId (C-17 swipe tests).
if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'touch';
    }
  }
  Object.defineProperty(window, 'PointerEvent', { configurable: true, value: PointerEventPolyfill });
}

// jsdom does not implement window.scrollTo (route scroll restoration calls it on every navigation).
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'scrollTo', { configurable: true, writable: true, value: () => undefined });
}

// Each test starts with a fresh shared storage mirror (re-read from the jsdom localStorage).
beforeEach(() => {
  resetSharedStorageAdapter();
});
