'use client';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {X,ChevronDown} from 'lucide-react';
import {AuthForm,type AuthMode} from './AuthForm';
import {NicknameForm} from './NicknameForm';
import {Logout} from './forms';
import {safeNext} from '@/lib/validation';

type Identity={loggedIn:boolean;nickname:string|null};
const AccountContext=createContext<{identity:Identity;open:()=>void}|null>(null);
export function AccountButton(){const context=useContext(AccountContext);if(!context)return null;const {identity,open}=context;
 if(!identity.loggedIn)return <button type="button" className="login-link account-trigger" onClick={open}>로그인 / 회원가입</button>;
 return <details className="account-menu"><summary className="login-link"><span aria-hidden="true">🐶</span><span className="account-name">{identity.nickname||'내 계정'}</span><ChevronDown size={15}/></summary><div className="account-dropdown">{!identity.nickname&&<button type="button" className="login-link" onClick={open}>닉네임 설정</button>}<Link className="login-link" href="/account">내 계정</Link><Logout/></div></details>;
}
export function AccountProvider({loggedIn,nickname,ready,children}:{loggedIn:boolean;nickname:string|null;ready:boolean;children:ReactNode}){
 const router=useRouter();const dialog=useRef<HTMLDialogElement>(null);const trigger=useRef<HTMLElement|null>(null);
 const [mode,setMode]=useState<AuthMode|'nickname'|null>(null);const [next,setNext]=useState('/');
 const isOpen=mode!==null;
 const [google,setGoogle]=useState(false);
 useEffect(()=>{if(!isOpen)return;let active=true;const controller=new AbortController();fetch('/api/auth/options',{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(active)setGoogle(data?.google===true);}).catch(()=>{});return()=>{active=false;controller.abort();};},[isOpen]);
 function close(){setMode(null);}
 function open(){trigger.current=document.activeElement as HTMLElement;setNext(safeNext(window.location.pathname+window.location.search));setMode(loggedIn?'nickname':'login');}
 useEffect(()=>{if(!isOpen)return;const element=dialog.current;if(!element)return;const overflow=document.body.style.overflow;element.showModal();document.body.style.overflow='hidden';return()=>{element.close();document.body.style.overflow=overflow;trigger.current?.focus();};},[isOpen]);
 function authenticated(destination:string){router.refresh();if(destination.startsWith('/nickname?')){setMode('nickname');}else if(destination!==next){close();router.replace(destination);}else close();}
 return <AccountContext.Provider value={{identity:{loggedIn,nickname},open}}>{children}{mode&&<dialog ref={dialog} className="account-dialog" aria-label={mode==='nickname'?'닉네임 설정':mode==='signup'?'회원가입':mode==='forgot'?'비밀번호 찾기':'로그인'} onCancel={close} onClick={event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}}}>
 <button type="button" className="dialog-close" aria-label="창 닫기" onClick={close}><X size={22}/></button>
 {mode==='nickname'?<section className="nickname-dialog"><span className="eyebrow">WALK TOGETHER</span><h1>🐶 어떤 이름으로 만날까요?</h1><p>글과 의견에 표시할 닉네임을 정해 주세요.</p><NicknameForm next={next} onSuccess={()=>{close();router.refresh();}}/></section>:<AuthForm key={mode} mode={mode} ready={ready} google={google} next={next} onSuccess={authenticated} onModeChange={setMode} onDismiss={close}/>}
 </dialog>}</AccountContext.Provider>;
}
