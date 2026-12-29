import { shallowRef, type ShallowRef } from 'vue';

interface Confirmation {
  message: string;
  action: string;
  resolve(accepted: boolean): void;
}

/** 当前待确认的操作，消息由 Vue 作为纯文本渲染。 */
export const confirmation: ShallowRef<Confirmation | null> = shallowRef(null);

export function confirmAction(message: string, action: string): Promise<boolean> {
  if (confirmation.value) return Promise.resolve(false);
  return new Promise<boolean>((resolve): void => {
    confirmation.value = { message, action, resolve };
  });
}

export function answerConfirmation(accepted: boolean): void {
  const pending: Confirmation | null = confirmation.value;
  confirmation.value = null;
  pending?.resolve(accepted);
}
