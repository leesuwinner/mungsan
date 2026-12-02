# 개발·검증·배포 안내

2026-12-02 기준 소스 안내입니다. 이번 GitHub 업로드는 웹 재배포나 DB 변경을 실행하지 않습니다.

## 환경 변수

실제 값은 `.env.local` 또는 배포 서비스의 환경 변수에만 저장합니다. `.env.example`에는 값이 없습니다.

| 이름 | 용도 | 노출 범위 |
| --- | --- | --- |
| `APP_ORIGIN` | 요청 출처 검사와 로그인 복귀 주소 | 서버 설정 |
| `DEMO_MODE` | DB 미설정 시 가상 샘플 표시 | 개발용 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 연결 주소 | 브라우저 공개 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 공개 연결 키 | 브라우저 공개 |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 카카오 지도 JavaScript 키 | 브라우저 공개 |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | 봇 확인 위젯 키 | 브라우저 공개 |
| `SUPABASE_SECRET_KEY` | 권한 확인 후 서버 DB 작업 | 서버 비밀 |
| `TURNSTILE_SECRET_KEY` | 서버 봇 검증 | 서버 비밀 |
| `RATE_LIMIT_SECRET` | 요청 제한·재인증 증명 서명 | 서버 비밀 |
| `TOUR_API_SERVICE_KEY` | 공공 자료 가져오기 | 서버 비밀·선택 |

서버 키는 `NEXT_PUBLIC_`로 시작하도록 바꾸면 안 됩니다. Google OAuth 비밀키는 Supabase의 공급자 설정에 저장하고 프론트엔드에 넣지 않습니다. 공개 키도 각 서비스의 허용 도메인을 설정해야 합니다.

## 실제 서비스 연결 순서

1. 별도의 개발용 Supabase와 DB 구조를 준비합니다. [DB 안내](../database/README.md)의 이력·한계를 먼저 확인합니다.
2. 공개/서버 연결 값과 `APP_ORIGIN`을 설정합니다.
3. Supabase의 인증 공급자 및 `/auth/callback` 복귀 주소를 설정합니다. 비밀번호 재설정 복귀도 확인합니다.
4. 카카오 지도 허용 주소와 Turnstile 허용 호스트에 로컬 또는 배포 주소를 등록합니다.
5. 관리자 권한은 DB의 `admin_users`를 통해 부여합니다. 이메일을 코드에 넣는 것만으로 관리자 권한을 부여하지 않습니다.
6. 비운영자 계정을 포함해 실제 로그인·쓰기·권한 거절 흐름을 확인합니다.

기존 서비스의 키·DB를 임의로 복사하거나 이 저장소의 SQL을 현재 운영 DB에 일괄 실행하지 마세요.

## 자동 검증

웹 폴더에서 실행합니다.

```powershell
npm run typecheck
npm run lint
npm run build
node scripts/check-app-offline.mjs
npx tsx scripts/check-map-boundary.ts
npx tsx scripts/check-community.ts
npx tsx scripts/check-account-db.ts
node scripts/check-account-routes.mjs
npx tsx scripts/check-report-photos.ts
```

PGlite 검사는 임시 로컬 DB를 사용합니다. `check-report-photos-live.ts`는 별도 승인된 실제 개발 DB 검증용이며, 일반 실행 순서에서 제외합니다. 실제 외부 DB를 수정하는 테스트를 자동 CI에 연결하지 마세요.

## Vercel 배포

- 프로젝트 Root Directory는 **`mungsan-vercel-compare`**로 설정합니다.
- Node 24.x, `npm run build`, Next.js 프레임워크를 사용합니다.
- `vercel.json`은 함수 리전을 `icn1`로 지정합니다.
- 배포 서비스에 필요한 환경 변수를 별도 등록합니다. 공공 데이터 수집 키는 수집 기능을 사용할 때만 필요합니다.
- 배포 주소가 바뀌면 인증 복귀 주소·지도 허용 도메인·봇 검증 호스트를 함께 확인합니다.
- GitHub 업로드만으로 자동 배포가 연결되지는 않습니다. 현재 운영 배포는 그대로 유지합니다.

## Android 다시 만들기

Node 24, JDK 17, Android SDK가 필요합니다. SDK는 현재 생성 스크립트 기준 `mungsan-android/.tools/android-sdk`에 둡니다. SDK 설치와 이용약관 동의는 개발 환경별로 별도 준비합니다.

```powershell
cd mungsan-android
npm ci
./build-pilot.ps1
```

스크립트는 로컬 서명키가 없으면 시험 키를 생성하고, 웹 `public/.well-known/assetlinks.json`의 **공개 지문**을 갱신합니다. 생성된 키와 비밀번호는 `.secrets`에서 비공개 보관합니다. 새 키로 만든 APK는 기존 설치본의 업데이트가 되지 않을 수 있으며, 주소 표시줄 없는 TWA 연결에는 해당 지문을 소유 웹에 배포해야 합니다. 시험용 키로 정식 스토어 앱을 출시하지 마세요.

## 로컬 작업본 구분

이 저장소는 기존 `mungsan-vercel-compare`와 `mungsan-android`에서 정리한 소스 보관본입니다. 최초 업로드 시 원래 실행 폴더와 GitHub 작업 폴더는 서로 별개입니다. 이후 이 저장소를 기준으로 작업하려면 개인 환경 값을 별도 설정하고 개발 경로를 명확히 정하세요. 양쪽 폴더의 수정이 자동 동기화되지는 않습니다.
