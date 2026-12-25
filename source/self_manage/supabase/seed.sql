insert into public.taunt_templates (category, emoji, message, sort_order)
values
  ('light', '🔥', '{target}, 오늘은 {sender}가 조금 앞서갑니다.', 1),
  ('light', '⚡', '{sender}: 이 페이스면 {target} 따라잡기 어렵겠는데요?', 2),
  ('light', '🎯', '{target}, 한 항목만 더 찍으면 분위기 바뀝니다.', 3),
  ('reply', '🛡️', '{sender}: 받아쳤습니다. 오늘 기록으로 증명합니다.', 4)
on conflict do nothing;
