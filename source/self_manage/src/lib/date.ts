const WEEKDAYS = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(key: string, days: number): string {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function getLifeDate(now: Date, dayStartHour: number): string {
  const shifted = new Date(now);
  if (shifted.getHours() < dayStartHour) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return toDateKey(shifted);
}

export function formatKoreanDate(key: string): string {
  const date = dateFromKey(key);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}`;
}

export function formatMonth(key: string): string {
  const date = dateFromKey(key);
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

export function getMonthDays(monthKey: string): string[] {
  const date = dateFromKey(monthKey);
  const year = date.getFullYear();
  const month = date.getMonth();
  const last = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: last }, (_, index) => toDateKey(new Date(year, month, index + 1)));
}

export function shiftMonth(monthKey: string, amount: number): string {
  const date = dateFromKey(monthKey);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + amount, 1));
}
