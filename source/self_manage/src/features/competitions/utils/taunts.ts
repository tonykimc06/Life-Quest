export const MAX_TAUNT_PER_DAY = 3;

export function canSendTaunt(sentToday: number, senderAllowsTaunts: boolean, receiverAllowsTaunts: boolean) {
  return senderAllowsTaunts && receiverAllowsTaunts && sentToday < MAX_TAUNT_PER_DAY;
}

export function formatTaunt(template: string, senderName: string, targetName: string) {
  return template.replaceAll("{sender}", senderName).replaceAll("{target}", targetName);
}
