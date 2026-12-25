import { dateFromKey, toDateKey } from "../../../lib/date";

export function getCompetitionDay(today: string, dayStartHour: number, now = new Date()) {
  const lifeDate = new Date(now);
  if (lifeDate.getHours() < dayStartHour) {
    lifeDate.setDate(lifeDate.getDate() - 1);
  }
  const key = toDateKey(lifeDate);
  return key > today ? today : key;
}

export function isRecordLocked(lifeDate: string, dayStartHour: number, now = new Date()) {
  const lockAt = dateFromKey(lifeDate);
  lockAt.setDate(lockAt.getDate() + 1);
  lockAt.setHours(dayStartHour, 0, 0, 0);
  return now.getTime() >= lockAt.getTime();
}

export function assertFairModeDate(lifeDate: string, dayStartHour: number, now = new Date()) {
  if (isRecordLocked(lifeDate, dayStartHour, now)) {
    throw new Error("마감된 날짜는 경쟁 기록을 수정할 수 없습니다.");
  }
}
