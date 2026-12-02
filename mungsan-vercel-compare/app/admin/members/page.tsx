import Link from 'next/link';
import {ApiError} from '@/lib/http';
import {listMembers} from '@/lib/admin-members';
import {memberPage,memberDate} from '@/lib/admin-member-view';
import {CONSENT_ACTIVE} from '@/lib/admin-consent-config';
import {AdminMemberAccess} from '@/components/AdminMemberAccess';
export const dynamic='force-dynamic';
export const metadata={title:'회원 관리',robots:{index:false,follow:false}};
export default async function Members({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const page=memberPage((await searchParams).page);
  let result;
  try{result=await listMembers(page);}catch(error){if(error instanceof ApiError&&(error.status===401||error.status===403))return <AdminMemberAccess/>;throw error;}
  return <div className="content"><Link className="back" href="/admin">← 장소·제보 관리</Link><div className="section-heading"><span className="eyebrow">MUNGSAN · MEMBERS</span><h1>회원 관리</h1><p>페이지당 20명 · 회원 상세에서 작성 이력과 동의 기록을 확인하세요.</p></div>{!CONSENT_ACTIVE&&<p className="notice">새 약관 동의 기능은 도입 준비 중입니다. 동의 기록이 없는 기존 회원을 이용 제한 대상으로 판단하지 마세요.</p>}<div className="card member-table-wrap"><table className="member-table"><caption className="sr-only">회원 목록</caption><thead><tr><th scope="col">회원</th><th scope="col">가입일</th><th scope="col">최근 로그인</th><th scope="col">권한</th><th scope="col">작성·신고</th><th scope="col">현행 버전 동의</th></tr></thead><tbody>{result.members.map(member=><tr key={member.id}><th scope="row"><Link href={'/admin/members/'+member.id}>{member.email??'이메일 없음'}</Link><small>{member.emailConfirmed?'이메일 인증 완료':'이메일 미인증'}</small></th><td>{memberDate(member.createdAt)}</td><td>{memberDate(member.lastSignInAt)}</td><td>{member.isAdmin?'운영자':'일반 회원'}</td><td>{member.suspended?'이용 정지':'가능'}</td><td>{member.consented?'기록 있음':'기록 없음'}</td></tr>)}</tbody></table>{!result.members.length&&<p className="empty">이 페이지에 회원이 없습니다.</p>}</div><nav className="place-pagination" aria-label="회원 목록 페이지">{page>1?<Link className="btn secondary" href={'/admin/members?page='+(page-1)}>이전</Link>:<span/>}<span>{page}페이지</span>{result.hasNext?<Link className="btn secondary" href={'/admin/members?page='+(page+1)}>다음</Link>:<span/>}</nav></div>;
}
