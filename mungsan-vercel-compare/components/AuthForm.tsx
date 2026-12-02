'use client';
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Eye,EyeOff,ShieldCheck} from 'lucide-react';
import {Captcha} from './forms';
import {safeNext} from '@/lib/validation';
export type AuthMode='login'|'signup'|'forgot'|'reset';
const titles={login:'다시 만나 반가워요',signup:'함께 걷기 시작해요',forgot:'비밀번호를 잊으셨나요?',reset:'새 비밀번호 설정'};
export function AuthForm({mode,ready,google=false,next='/',error:initialError='',changed=false,onSuccess,onModeChange,onDismiss}:{mode:AuthMode;ready:boolean;google?:boolean;next?:string;error?:string;changed?:boolean;onSuccess?:(next:string)=>void;onModeChange?:(mode:AuthMode)=>void;onDismiss?:()=>void}){
 const router=useRouter();
 const [token,setToken]=useState(''),[attempt,setAttempt]=useState(0),[busy,setBusy]=useState(false),[show,setShow]=useState(false);
 const [error,setError]=useState(initialError),[notice,setNotice]=useState(changed?'비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.':'');
 const destination=safeNext(next);const suffix='?next='+encodeURIComponent(destination);
 async function send(url:string,data:unknown){const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await res.json();if(!res.ok)throw new Error(result.error?.message||'요청을 처리하지 못했습니다.');return result;}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setError('');setNotice('');const form=e.currentTarget;const f=new FormData(form);const password=String(f.get('password')||'');if((mode==='signup'||mode==='reset')&&password!==f.get('confirm')){setError('비밀번호가 서로 일치하지 않습니다.');return;}setBusy(true);
 try{const path={login:'login',signup:'signup',forgot:'forgot-password',reset:'password'}[mode];
 const data=mode==='reset'?{password}:mode==='forgot'?{email:f.get('email'),captcha:token}:{email:f.get('email'),password,next:destination,captcha:token};
 const result=await send('/api/auth/'+path,data);
 if(mode==='login'||(mode==='signup'&&!result.confirmation)){if(onSuccess){onSuccess(safeNext(result.next));}else{router.replace(safeNext(result.next));router.refresh();}return;}
 if(mode==='reset'){router.replace('/login?changed=1');router.refresh();return;}
 form.reset();setNotice(mode==='signup'?'가입 가능한 주소라면 인증 메일이 발송됩니다. 이 브라우저에서 메일의 링크를 열어 닉네임 설정까지 완료해 주세요. 기존 계정은 로그인 또는 비밀번호 찾기를 이용해 주세요.':'가입된 이메일이라면 재설정 메일이 발송됩니다. 이 브라우저에서 링크를 열어 주세요. 스팸함도 확인해 주세요.');
 }catch(e){setError((e as Error).message);}finally{setBusy(false);setToken('');setAttempt(n=>n+1);}}
 async function googleLogin(){setBusy(true);setError('');try{const result=await send('/api/auth/google',{next:destination});window.location.assign(result.url);}catch(e){setError((e as Error).message);setBusy(false);}}
 return <div className="login-card auth-card"><span className="eyebrow">WALK TOGETHER</span><h1>{titles[mode]}</h1><p>{mode==='login'?'이메일을 아이디로 사용해요. 산책 경험을 함께 나눠요.':mode==='signup'?'이메일·구글 인증 후 닉네임 설정까지 완료해 주세요.':mode==='forgot'?'가입한 이메일로 비밀번호 재설정 링크를 보내드려요. 기존 이메일 링크 사용자도 여기에서 비밀번호를 만들 수 있어요.':'10자 이상의 새 비밀번호를 입력해 주세요.'}</p>
 {(mode==='login'||mode==='signup')&&<><button type="button" className="btn google-btn full" disabled={!ready||!google||busy} onClick={googleLogin}>Google 계정으로 계속하기</button>{!google&&<p className="help">구글 로그인 연결을 준비 중입니다.</p>}<div className="auth-divider">또는 이메일로 {mode==='login'?'로그인':'가입'}</div></>}
 <form onSubmit={submit}>
 {mode!=='reset'&&<label>이메일 주소<input type="email" name="email" required maxLength={254} autoComplete="email" placeholder="you@example.com"/></label>}
 {mode!=='forgot'&&<><label>{mode==='reset'?'새 비밀번호':'비밀번호'}<span className="password-input"><input name="password" type={show?'text':'password'} required minLength={mode==='login'?1:10} maxLength={128} autoComplete={mode==='login'?'current-password':'new-password'} placeholder={mode==='login'?'비밀번호 입력':'10자 이상 입력'}/><button type="button" aria-label={show?'비밀번호 숨기기':'비밀번호 표시'} aria-pressed={show} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>{(mode==='signup'||mode==='reset')&&<label>비밀번호 확인<input name="confirm" type={show?'text':'password'} required minLength={10} maxLength={128} autoComplete="new-password" placeholder="비밀번호를 한 번 더 입력"/></label>}</>}
 {mode!=='reset'&&<Captcha key={attempt} onToken={setToken} attempt={attempt}/>}
 {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<div className="notice success" role="status">{notice}</div>}
 <button className="btn full" disabled={!ready||busy||(mode!=='reset'&&!token)}>{busy?'처리 중…':{login:'로그인',signup:'이메일로 회원가입',forgot:'재설정 메일 받기',reset:'비밀번호 변경'}[mode]}<ArrowRight size={18}/></button>
 </form>
 <div className="auth-links">{onModeChange?<>{mode!=='login'&&<button type="button" onClick={()=>onModeChange('login')}>로그인으로 돌아가기</button>}{mode==='login'&&<><button type="button" onClick={()=>onModeChange('signup')}>회원가입</button><button type="button" onClick={()=>onModeChange('forgot')}>비밀번호 찾기</button></>}</>:<>{mode==='login'?<><Link href={'/signup'+suffix}>회원가입</Link><Link href="/forgot-password">비밀번호 찾기</Link></>:<Link href={'/login'+suffix}>로그인으로 돌아가기</Link>}</>}</div>
 {onDismiss?<button type="button" className="text-link" onClick={onDismiss}>로그인 없이 둘러보기 <ArrowRight size={15}/></button>:<Link className="text-link" href="/">로그인 없이 둘러보기 <ArrowRight size={15}/></Link>}
 <div className="login-note"><ShieldCheck size={17}/><small>공개 글에는 이메일 대신 별칭이 표시됩니다.</small></div></div>;
}
