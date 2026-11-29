import { Service } from '@angular/core';

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Shares a text with the share sheet of the phone (Android and iPhone), or copies it to the clipboard
 * where the browser has no share sheet. Nothing is sent anywhere by the app itself.
 */
@Service()
export class ShareService {
  async shareText(title: string, text: string): Promise<ShareResult> {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled';
        }
        // Another error (for example a blocked share): fall back to the clipboard.
      }
    }
    return this.copyText(text);
  }

  /** Copies a text to the clipboard. */
  async copyText(text: string): Promise<'copied' | 'failed'> {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
