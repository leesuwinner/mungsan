'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Captcha} from './forms';

export function AccountWithdrawal({isAdmin,verified,google,password,reauthError}:{isAdmin:boolean;verified:boolean;google:boolean;password:boolean;reauthError:boolean}){
 const [confirmation,setConfirmation]=useState(''),[understood,setUnderstood]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(reauthError?'본인 확인이 완료되지 않았습니다. 같은 계정을 선택해 다시 확인해 주세요.':'');
 const [token,setToken]=useState(''),[attempt,setAttempt]=useState(0);
 async function request(url:string,method:string,data:unknown){const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(result.error?.message||'요청을 처리하지 못했습니다. 다시 시도해 주세요.');return result;}
 async function reauth(method:'google'|'password',event?:FormEvent<HTMLFormElement>){event?.preventDefault();setBusy(true);setError('');const form=event?.currentTarget;try{const result=await request('/api/account/reauth','POST',method==='google'?{method}:{method,password:new FormData(form!).get('password'),captcha:token});window.location.assign(result.url||result.next);}catch(e){setError((e as Error).message);setBusy(false);setToken('');setAttempt(n=>n+1);}}
 if(isAdmin)return <section className="card"><h2>회원 탈퇴</h2><p>운영자 계정은 관리 권한을 다른 운영자에게 인계한 뒤 탈퇴할 수 있습니다.</p><p>문의: <a href="mailto:lisuin0802@gmail.com">lisuin0802@gmail.com</a></p></section>;
 return <section className="form-card account-withdrawal"><h2>회원 탈퇴</h2><p>탈퇴하면 아래 정보가 삭제되며 복구할 수 없습니다.</p><ul><li>계정, 닉네임, 동의 기록, 본인의 이용 정지 기록</li><li>작성한 후기·질문·글 신고와 로그인 상태에서 보낸 의견</li><li>로그인 상태에서 첨부한 장소 제보 사진 (닉네임 공개 여부와 관계없이)</li><li>직접 만든 함께걷기 모임·연락방 주소와 해당 모임의 신청·신고·운영 기록</li><li>본인의 함께걷기 신청·신고·알림과 작성한 운영 기록</li></ul><p>앞으로 예정된 모임의 대기·승인된 참여자와 신청한 모임의 모집자에게는 취소 소식을 서비스 내 알림으로 남깁니다. 다른 회원의 계정과 다른 모임은 유지됩니다.</p><p>검토 후 지도에 반영된 장소는 유지됩니다. 비회원 제보·의견은 계정과 연결되어 있지 않아 삭제가 필요하면 <a href="mailto:lisuin0802@gmail.com">문의</a>해 주세요. 외부 오픈톡의 대화나 다른 서비스 계정은 삭제되지 않습니다.</p>
 <p className="help">앱의 현재 DB에서 처리되는 삭제 범위입니다. 외부 공급자의 로그·복구 사본의 파기 시점까지 즉시 삭제로 보장하지 않습니다.</p>
 {verified?<p className="notice success" role="status">본인 확인을 완료했습니다. 확인 후 5분 이내에 탈퇴할 수 있습니다.</p>:<div className="account-reauth"><h3>먼저 본인 확인을 해 주세요</h3><p>현재 로그인한 계정으로 다시 확인합니다.</p>{google&&<button type="button" className="btn full" disabled={busy} onClick={()=>void reauth('google')}>Google 계정으로 본인 확인</button>}{password&&<form onSubmit={e=>void reauth('password',e)}><label>현재 비밀번호<input name="password" type="password" required maxLength={128} autoComplete="current-password"/></label><Captcha key={attempt} attempt={attempt} onToken={setToken}/><button className="btn full" disabled={busy||!token}>비밀번호로 본인 확인</button></form>}{!google&&!password&&<p>연결된 인증 방식을 확인하지 못했습니다. 문의 이메일로 연락해 주세요.</p>}</div>}
 <form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await request('/api/account','DELETE',{confirmation,understood});window.location.replace('/login?withdrawn=1');}catch(e){setError((e as Error).message);setBusy(false);}}}>
 <label className="consent-row"><input type="checkbox" checked={understood} onChange={e=>setUnderstood(e.target.checked)} disabled={busy}/>삭제 범위와 모임 취소를 확인했습니다.</label>
 <label>확인을 위해 ‘회원 탈퇴’를 입력해 주세요<input value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" disabled={busy}/></label>
 <button className="btn full" disabled={busy||!verified||!understood||confirmation!=='회원 탈퇴'}>{busy?'처리 중…':'계정과 작성글 영구 삭제'}</button>
 </form>{error&&<p className="form-error" role="alert">{error}</p>}<Link href="/account">본인 확인 상태 다시 확인</Link></section>;
}
