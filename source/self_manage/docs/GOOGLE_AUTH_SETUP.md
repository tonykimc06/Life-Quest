# Google Auth Setup

OAuth 방식은 Supabase Auth의 Google provider와 Expo `AuthSession` PKCE 플로우를 사용합니다.

1. Google Cloud Console에서 OAuth client를 만듭니다.
2. Supabase `Authentication > Providers > Google`에 client id와 secret을 입력합니다.
3. Supabase `Authentication > URL Configuration`에 앱 리디렉션 URL을 추가합니다.

```text
lifequest://auth/callback
```

4. Expo Go 개발 중에는 터미널에 표시되는 개발 리디렉션 URL도 Supabase redirect allow list에 추가합니다.

앱 코드는 `src/features/auth/AuthContext.tsx`에서 `signInWithOAuth({ provider: "google" })`을 호출하고, 브라우저 인증 완료 후 Supabase가 발급한 코드를 `exchangeCodeForSession`으로 교환합니다.
