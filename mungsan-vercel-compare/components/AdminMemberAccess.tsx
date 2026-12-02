import Link from 'next/link';
export function AdminMemberAccess(){return <div className="center-state"><h1>운영자 권한이 필요합니다</h1><p>등록된 운영자 계정으로 로그인해 주세요.</p><Link className="btn" href="/login?next=/admin/members">로그인</Link></div>;}
