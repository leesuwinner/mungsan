'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
export function MemberRestrictionForm({id,suspended,protectedMember}:{id:string;suspended:boolean;protectedMember:boolean}){
  const router=useRouter();const [reason,setReason]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  if(protectedMember)return <p className="notice">운영자 계정은 이용 정지·해제 대상에서 보호됩니다.</p>;
  return <form className="form-card" onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');try{
    const response=await fetch(`/api/admin/members/${id}/restriction`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({suspended:!suspended,expected:suspended,reason})});
    const data=await response.json();if(!response.ok)throw new Error(data.error?.message||'처리하지 못했습니다.');
    setMessage(data.suspended?'이용 정지를 적용했습니다.':'이용 정지를 해제했습니다.');setReason('');setConfirmed(false);router.refresh();
  }catch(error){setMessage((error as Error).message);}finally{setBusy(false);}}}>
    <h3>{suspended?'이용 정지 해제':'이용 정지'}</h3><p className="help">후기·질문 작성과 게시글 신고를 제한합니다. 로그인·공개 탐색·본인 글 삭제는 유지됩니다. 비회원 장소 제보는 계정과 연결되지 않아 제한 대상이 아닙니다.</p>
    <label>처리 사유 (5~500자)<textarea required minLength={5} maxLength={500} rows={3} value={reason} onChange={e=>setReason(e.target.value)} disabled={busy} placeholder="확인한 사실과 처리 근거를 적어주세요. 불필요한 개인정보는 적지 마세요."/></label>
    <label className="consent-row"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy}/>대상 회원과 처리 내용을 확인했습니다.</label>
    {message&&<p role="status" className="notice">{message}</p>}<button className="btn" disabled={busy||!confirmed||reason.trim().length<5}>{busy?'처리 중…':suspended?'정지 해제 적용':'이용 정지 적용'}</button>
  </form>;
}
