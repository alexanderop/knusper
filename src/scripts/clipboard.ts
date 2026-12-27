import { toast } from '@ui-sdk/web/toast';

/** Says `done` after copying. Without clipboard access it says `failed`. */
export async function copyText(text: string, done: string, failed: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(failed);
  }
}
