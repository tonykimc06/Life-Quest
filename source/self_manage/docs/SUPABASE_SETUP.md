# Supabase Setup

1. Supabase 프로젝트를 만들고 `Project Settings > API`에서 URL과 anon key를 확인합니다.
2. 앱 루트에 `.env`를 만들고 아래 값을 채웁니다.

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

3. Supabase CLI로 로그인한 뒤 마이그레이션과 시드를 적용합니다.

```bash
npx supabase link --project-ref your-project-ref
npx supabase db push
npx supabase db query --file supabase/seed.sql
```

4. Expo를 재시작합니다. 환경변수 변경 후에는 Metro를 다시 켜야 앱에 반영됩니다.

```bash
npm run start
```

로컬 개인 기록은 `AsyncStorage`에 유지됩니다. Supabase는 로그인 프로필, 경쟁방, 경쟁 기록, 도발 메시지에만 사용합니다.
