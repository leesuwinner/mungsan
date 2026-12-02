# DB 구조 파일 안내

이 폴더는 **SQL 변경 이력 보관용**이며 실제 회원·장소·제보 행 데이터는 포함하지 않습니다.

## 파일 위치

| 위치 | 범위 |
| --- | --- |
| `history/001_core.sql`, `002_operations.sql` | 초기 테이블·권한·운영 함수 |
| `history/2026*.sql` | 이전 개발 폴더에 남아 있는 장소 처리·음식점·회원·보관·의견·닉네임 변경 이력 |
| `../mungsan-vercel-compare/docs/community-schema.sql` | 커뮤니티 구조·서버 명령 함수, 로컬 테스트에서도 사용 |
| `../mungsan-vercel-compare/docs/community-edit-delete.sql` | 커뮤니티 수정·삭제 관련 기록 |
| `../mungsan-vercel-compare/supabase/migrations/` | 최근 탈퇴 시 커뮤니티 정리와 사진 첨부 변경 |

초기 이력은 기존 `mungsan-web/supabase/migrations`에서, 현재 변경은 `mungsan-vercel-compare`에서 보존했습니다. 파일마다 이미 반영된 수정이 겹칠 수 있으므로 나열 순서대로 일괄 실행하는 설치 프로그램으로 간주하지 마세요.

빈 DB에서 전체 재구성, 실제 DB의 최종 구조와의 차이, Auth·Storage·예약 작업 설정까지 모두 재현하는 검증은 이번 소스 업로드 범위에 포함하지 않았습니다. 해당 작업이 필요하면 별도 개발 DB에서 통합 설치 절차를 만들고 검증해야 합니다. 과거 회원 동의 관련 SQL이 존재해도 현재 웹의 약관·동의 공개 완료를 뜻하지 않습니다.

현재 운영 DB에 삭제·초기화·일괄 재설치를 실행하지 않습니다. 운영 관리자 UUID, 사용자 생성 기록, Storage 파일과 자동 정리 예약 설정은 이 소스 보관본으로 대체되지 않습니다.
