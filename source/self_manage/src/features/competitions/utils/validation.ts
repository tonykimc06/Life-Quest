import { CreateCompetitionInput } from "../types";

export function normalizeInviteCode(code: string) {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function validateInviteCode(code: string) {
  const normalized = normalizeInviteCode(code);
  if (normalized.length < 6 || normalized.length > 10) {
    return "초대 코드는 6~10자리여야 합니다.";
  }
  return null;
}

export function validateCompetitionInput(input: CreateCompetitionInput) {
  if (!input.name.trim()) return "경쟁방 이름을 입력하세요.";
  if (!input.categories.length) return "최소 1개 평가항목을 선택하세요.";
  if (input.startDate > input.endDate) return "종료일은 시작일 이후여야 합니다.";
  return null;
}
