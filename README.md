# 🐾 멍산책

**반려견과 함께 갈 장소를 찾고, 함께 걸을 이웃을 만나는 서비스**

전국 공원·산책로와 반려견 동반 음식점·카페를 지도에서 탐색하고, 장소 제보와 함께걷기 모임으로 정보를 나눕니다.

- **웹 베타:** [멍산책 열기](https://mungsan-web-compare.vercel.app)
- **기준일:** 2026-12-02
- **단계:** 웹 베타 운영 / Android 시험 앱 제작 / Play Store 미출시
- **저장 범위:** 현재 웹·Android 소스, DB 구조 변경 파일, 설정 예시와 개발 안내. 실제 회원·제보 데이터와 인증키는 포함하지 않습니다.

## 주요 기능

| 영역 | 코드에 구현된 기능 |
| --- | --- |
| 산책길 찾기 | 공원·산책로 검색, 지역·분류 필터, 목록 페이지 이동, 카카오 지도와 장소 선택 |
| 음식점·카페 | 동반 가능 범위와 제한 조건, 확인 시점, 상세 정보와 길찾기 |
| 내 위치 | 브라우저 위치 권한 요청, 현재 위치 표시, 검색 조건 안에서 가까운 직선거리 순 목록 |
| 장소 제보 | 새 장소 추천·정보 수정, 시·도/시·군·구와 상세 위치, 선택 사진 최대 3장 |
| 사진 검토 | 운영자 검토 후 대표 사진 선택, 사진 숨김, 선택에 따른 닉네임·익명 출처 표시 |
| 함께걷기 | 모임 작성·조회·수정·삭제, 조건 필터, 신청·취소, 모집자 승인·반려, 승인자에게 연락방 주소 제공 |
| 커뮤니티 운영 | 모임 신고, 운영자 숨김·복원·취소, 처리 기록, 사이트 내부 알림 |
| 로그인·계정 | 로그인 모달, 이메일·비밀번호 및 Google 로그인, 닉네임 중복 확인, 계정 화면·재인증 후 탈퇴 |
| 운영자 | 장소·제보·회원·신고·의견 관리, 서버에서 운영자 권한 확인 |
| 개선 의견 | 회원 닉네임 / 비회원 익명 번호로 의견 접수, 관리자 확인 |
| Android 시험 앱 | 기존 웹을 여는 TWA, 발바닥 아이콘, 웹 연결 인증, 오프라인 안내 |

공공 API 정보는 현장 확인과 다릅니다. 입장 조건이 불분명한 장소는 **확인 필요**로 표시하며, 제보 사진과 장소 정보는 관리자 검토 후 공개합니다. 위치 좌표는 앱 서버에 저장하지 않고 지도 표시에 사용합니다. 외부 지도·로그인 서비스는 각 서비스의 처리 범위를 따릅니다.

## 화면과 URL

| 경로 | 화면 |
| --- | --- |
| `/` | 산책길 찾기 |
| `/dining` | 음식점·카페 찾기 |
| `/places/[id]` | 장소 상세 |
| `/places/[id]/posts/new` | 장소 관련 글 작성 |
| `/reports` | 장소 제보 |
| `/feedback` | 개선 의견 보내기 |
| `/community` | 함께걷기 목록 |
| `/community/new` | 모임 작성 |
| `/community/[id]` | 모임 상세·신청 |
| `/community/[id]/edit` | 본인 모임 수정 |
| `/community/my` | 내 모임 |
| `/community/notifications` | 함께걷기 알림 |
| `/login`, `/signup` | 로그인·회원가입 (공통 로그인 모달도 제공) |
| `/nickname` | 닉네임 설정 |
| `/forgot-password`, `/reset-password` | 비밀번호 재설정 |
| `/account` | 계정 확인·탈퇴 |
| `/admin` | 장소·제보 등 운영 화면 |
| `/admin/community` | 함께걷기 운영 |
| `/admin/feedback` | 개선 의견 관리 |
| `/admin/members`, `/admin/members/[id]` | 회원 목록·상세 |

`[id]`는 실제 데이터 식별자입니다. 관리자 메뉴는 이메일 문자열만으로 허용하지 않고 로그인과 DB의 운영자 권한을 확인합니다.

## 구성과 기술

```text
브라우저 / Android TWA
        │
        ▼
Next.js 웹 · 서버 API (Vercel, 서울 리전 설정)
        ├─ Supabase Auth / PostgreSQL / 비공개 사진 Storage
        ├─ Cloudflare Turnstile · 요청 제한
        └─ 공공 TourAPI 자료 가져오기

브라우저 ─ 카카오 지도 / 위치 권한 / 외부 길찾기
```

| 구분 | 사용 기술 |
| --- | --- |
| 웹 | Next.js 16.4.6, React 19.3.1, TypeScript, CSS, Lucide |
| 서버 | Next.js Route Handlers, Zod 입력 검증, Sharp 이미지 처리 |
| 데이터 | Supabase PostgreSQL·Auth·Storage, RLS, 서버 전용 DB 함수 |
| 연동 | Kakao Maps, 한국관광공사 TourAPI, Google OAuth, Cloudflare Turnstile |
| 배포 | Vercel (`icn1`), 기존 Netlify와 분리 |
| Android | Bubblewrap 1.28.0, Android Browser Helper, TWA, JDK 17 |
| 글꼴 | Jua · Gowun Dodum, 동봉된 OFL 라이선스 참고 |

## 폴더 구조

기존 빌드 스크립트의 상대 경로가 유지되도록 프로젝트 폴더 이름을 보존했습니다.

```text
mungsan/
├─ README.md
├─ .gitignore
├─ docs/
│  ├─ DEVELOPMENT.md       # 실행·검증·배포 안내
│  ├─ STATUS.md            # 완료 범위와 남은 검증
│  └─ DATA_AND_LICENSES.md # 데이터·비밀정보·출처 구분
├─ database/history/      # 이전 개발 폴더의 DB 변경 이력 참고본
├─ mungsan-vercel-compare/
│  ├─ app/                # 화면, API, 인증 콜백
│  ├─ components/         # 지도·목록·로그인·제보·운영자 UI
│  ├─ lib/                # DB 접근, 검증, 지도·위치·사진 처리
│  ├─ types/              # 도메인 타입
│  ├─ public/             # 글꼴·앱 아이콘·오프라인 안내
│  ├─ scripts/            # 검증·앱 아이콘 생성
│  ├─ docs/               # 커뮤니티 SQL와 Android 작업 기록
│  ├─ supabase/migrations/# 최근 탈퇴·사진 기능 변경
│  └─ .env.example        # 값이 없는 설정 템플릿
└─ mungsan-android/
   ├─ project/            # Android 프로젝트와 Gradle Wrapper
   ├─ generate.mjs        # 웹 manifest에서 시험 앱 생성
   ├─ prepare-pilot-key.mjs
   ├─ build-pilot.ps1
   └─ README.md
```

## 로컬 실행

Node.js **24.x**를 준비합니다. 아래는 PowerShell 기준입니다.

```powershell
git clone https://github.com/leesuwinner/mungsan.git
cd mungsan/mungsan-vercel-compare
npm ci
Copy-Item .env.example .env.local
npm run dev
```

[http://127.0.0.1:3000](http://127.0.0.1:3000)을 엽니다. 기본 예시는 `DEMO_MODE=true`이며 실제 장소가 아닌 샘플 1건만 표시합니다. 지도·로그인·쓰기·실제 목록은 외부 서비스 설정이 필요합니다.

실제 연동 시 `.env.local`에 **본인 개발 환경의 키**를 입력하고 `DEMO_MODE=false`로 바꿉니다. 비밀키를 Git에 넣지 마세요. [환경 변수·DB 준비·배포 안내](docs/DEVELOPMENT.md)를 참고하세요.

```powershell
npm run typecheck
npm run lint
npm run build
node scripts/check-app-offline.mjs
```

## Android 시험 앱

웹 소스를 함께 둔 상태에서 `mungsan-android`의 [안내](mungsan-android/README.md)를 따릅니다. 생성 도구는 형제 폴더의 웹 manifest·아이콘을 사용합니다.

- 시험 ID: `app.mungsan.pilot`, 버전 `0.1.0-pilot`
- 최소 Android 7 / 대상 API 36
- SDK·개인 서명키·APK·AAB는 Git에서 제외했습니다.
- 서명키를 새로 만들면 공개 인증서 지문이 바뀝니다. 웹의 연결 인증 파일과 일치시켜야 합니다.
- **APK 빌드·서명 검사는 통과했지만 실제 휴대폰 전체 흐름 검증과 Play Store 제출은 아직 하지 않았습니다.**

## 현재 한계와 다음 작업

1. 약관·개인정보처리방침과 공개 가입 동의 흐름은 아직 출시 완료 상태가 아닙니다. 관련 초안은 배포 검사에서 차단합니다.
2. 함께걷기 이메일·푸시 알림은 미구현이며, 현재 알림은 사이트 내부 소식함입니다.
3. 회원 간 차단, 일반 사용자 Google 가입 공개 범위, 실제 다계정 흐름 검증이 남아 있습니다.
4. Android 실기기 로그인·위치·사진·뒤로가기·오프라인 복구 검증과 스토어 등록 준비가 필요합니다.
5. 이 저장소는 **소스 보관본**입니다. DB 행·업로드 사진·전체 운영 설정 백업이 아니며, 새 DB의 완전 자동 설치를 검증한 상태도 아닙니다.

상세 상태는 [STATUS.md](docs/STATUS.md), DB 파일 범위는 [database/README.md](database/README.md)에 정리했습니다.

## 데이터와 라이선스

공공 이미지의 출처·개별 이용 조건과 글꼴 라이선스는 별도로 적용됩니다. 이 저장소에 오픈소스 라이선스를 임의로 부여하지 않았습니다. [데이터·라이선스 안내](docs/DATA_AND_LICENSES.md)를 확인하세요.
