# Android 시험 앱 및 출시 준비 점검

2026-12-01 기준. 코드 확인, 빌드 확인, 실제 휴대폰 검증을 구분한다. Play Console 제출·결제는 진행하지 않는다.

## 구현 범위

- 별도 `mungsan-android` 프로젝트에 TWA 시험 앱을 생성했다. 기존 웹 서비스와 같은 데이터·로그인 흐름을 사용한다.
- 웹에 앱 manifest, 기존 SVG 발바닥 기반 PNG 3종, 시험 앱 인증서의 Digital Asset Links를 추가했다.
- 오프라인 안내만 캐시하는 서비스 워커를 추가했다. 로그인/회원 페이지 응답, API 응답, 지도, 사진, 제보 원문을 캐시 저장하지 않는다. 서버 오류 응답은 임의로 정상 오프라인 화면으로 덮지 않는다.
- 공개 정적 앱 자산은 인증 세션 갱신 proxy 대상에서 제외했다. API·회원 화면의 인증 검증은 유지한다.
- 서비스 워커의 API/쓰기/외부 요청 제외, 온라인 응답 보존, 오프라인 안내, 자체 캐시 정리 범위를 자동 검사한다.
- 아직 공개되지 않은 약관 초안을 공개하거나 동의 기능을 우회하지 않았다. 기존 DB·권한·OAuth 설정은 변경하지 않았다.

## 출시 전 우선 보완 항목

| 우선순위 | 항목 | 확인 근거 / 남은 일 |
|---|---|---|
| 1 | 개인정보처리방침·약관 공개 및 필요한 동의 | `CONSENT_ACTIVE=false`, `check-release.mjs`에서 관련 초안 공개 차단. 운영자·보관/삭제·외부 처리 업체 안내 확정 후 반영 필요 |
| 1 | 커뮤니티 이용자 신고·차단 | 모임 신고·운영자 숨김/취소 구현 확인. 사용자가 다른 사용자를 차단하는 기능은 현재 함께걷기 UI/명령에서 확인되지 않음. 게시글 신고와 이용자 신고·차단을 구분해 보완 필요 |
| 1 | 실제 안드로이드 시험 | Google 로그인·복귀, 위치 허용/거부, 사진 첨부, 뒤로가기, CAPTCHA, 오프라인 복구 등 실제 기기 확인 필요 |
| 1 | 탈퇴·외부 삭제 안내 | `/account`, 재인증 후 탈퇴 API 존재. Play 등록용 외부 삭제 요청/안내 URL과 실제 비운영자 테스트 확인 필요. 운영자는 권한 인계 후 탈퇴하도록 제한 |
| 2 | 데이터 보안 양식 | 이메일·닉네임·제보 사진·게시글·위치 및 Supabase/Vercel/Cloudflare/카카오/Google의 처리 범위를 조사해 작성. 서버에 좌표를 저장하지 않는다는 사실만으로 위치 데이터 미수집을 선언하지 않음 |
| 2 | 운영 배포 구성 | 현재 개발용 Supabase를 사용하는 베타. 정식 운영용 분리 또는 운영 전환 기준, 백업·복구·비용·관리자 계정 정책 확인 |
| 2 | Google 로그인 공개 범위 | 과거 외부 테스트 모드로 설정한 이력이 있음. 테스트 사용자 외 일반 계정 가입 가능 여부와 Google 인증 앱 공개 상태 재확인 필요 |
| 2 | Play Console | 개발자 계정 본인 확인·등록비, 앱 ID/서명·정식 도메인 결정, 스토어 설명·스크린샷·등급·앱 접근 안내 준비 |
| 2 | 개인 계정 비공개 테스트 | 해당 신규 개인 개발자 계정이면 최소 12명 연속 14일 테스트 후 출시 권한 신청. 테스트 완료가 자동 승인을 의미하지 않음 |
| 3 | 알림 | 함께걷기 소식함 구현 확인. UI가 '현재 이메일 알림은 제공하지 않습니다'로 안내. 이메일/네이티브 푸시 구현 완료로 표시하지 않음 |

## 실제 기기에서 확인할 흐름

홈 → 음식점·카페 → 장소 상세 → 외부 길찾기 → 앱 복귀.
홈 → 로그인 모달 → 구글 계정 선택 → 앱 복귀 → 닉네임/로그아웃.
내 위치 최초 허용·거부·재시도, 백그라운드 전환 후 복귀.
기존 제보 방식으로 사진 1~3장 첨부, 관리자 검토·대표 이미지 반영.
함께걷기 작성/수정/삭제·신청/승인/반려·연락방 권한.
한 번 온라인 실행 후 인터넷 끊김 및 복구. 앱 최초 실행부터 오프라인인 경우 안내 자산이 아직 저장되지 않아 브라우저 기본 오류가 나올 수 있다.

## 공식 근거

- TWA/소유 관계 인증: https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2
- 공개 UGC 신고·사용자 차단: https://support.google.com/googleplay/android-developer/answer/18265346
- 사용자 데이터·탈퇴: https://support.google.com/googleplay/android-developer/answer/10144311
- 데이터 보안 양식: https://support.google.com/googleplay/android-developer/answer/10787469
- 개인 개발자 테스트 요건: https://support.google.com/googleplay/android-developer/answer/14151465

빌드·배포 결과는 검증이 끝난 뒤 아래 기록에 추가한다. 실제 기기 통과 여부는 사용자 확인을 받기 전까지 미검증으로 유지한다.


## 이번 실행의 검증 결과

- Web: typecheck, lint, production build 통과. `node scripts/check-app-offline.mjs` 통과.
- Android: `assembleRelease bundleRelease lintRelease` 통과. Lint 0 errors / 8 warnings(생성 템플릿의 미사용 리소스/테마 아이콘 개선 항목).
- APK 서명 검사 통과(v2). 파일 크기 1,252,099 bytes. 패키지 `app.mungsan.pilot`, minSdk 24, targetSdk 36 확인.
- APK SHA-256: `115C41C748552F891E60FA4E81AA42AD58A3BE7D11F24343A615835C2E7D0F8E`.
- Vercel 배포 `dpl_2jmSpFpewQDjG1qr9iWkya7B7upf` READY, 기존 production alias 반영.
- 실제 production의 manifest, assetlinks, sw.js, offline.html, paw-512.png HTTP 200 확인. 정적 자산에 세션 쿠키가 새로 설정되지 않음.
- 웹의 앱 연결 인증서 지문과 APK 서명 인증서 일치 확인.
- 실제 휴대폰 설치/실행, 브라우저의 DAL 최종 승인, 로그인/GPS/사진첨부는 아직 미검증.
- 플레이스토어 제출 및 계정 결제는 진행하지 않음.

- 배포된 오프라인 안내 페이지를 모바일 크기 브라우저에서 확인했다. 실제 기기 오프라인 전환 테스트와는 별개다.
