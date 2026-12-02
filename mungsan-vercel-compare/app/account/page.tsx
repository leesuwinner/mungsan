import {redirect} from 'next/navigation';
import {currentUser,adminClient,sessionClient} from '@/lib/supabase';
import {recentAuth} from '@/lib/account-auth';
import {AccountWithdrawal} from '@/components/AccountWithdrawal';
export const metadata={title:'내 계정'};
export default async function Page({searchParams}:{searchParams:Promise<{reauth?:string}>}){
 const user=await currentUser();if(!user)redirect('/login?next=/account');
 const db=adminClient(),q=await searchParams;
 const [profile,admin,consents,auth]=await Promise.all([
  db.from('profiles').select('display_name,nickname_set').eq('user_id',user.id).maybeSingle(),
  db.from('admin_users').select('user_id').eq('user_id',user.id).eq('active',true).maybeSingle(),
  db.from('member_consents').select('version,accepted_at').eq('user_id',user.id).order('accepted_at',{ascending:false}),
  (await sessionClient()).auth.getSession(),
 ]);
 if(profile.error||admin.error||consents.error||auth.error)throw Error('ACCOUNT_LOOKUP');
 const verified=!!auth.data.session&&await recentAuth(user.id,auth.data.session.access_token);
 return <div className="content narrow account-page"><h1>내 계정</h1><section className="card"><h2>🐶 {profile.data?.nickname_set?profile.data.display_name:'닉네임 미설정'}</h2><p className="account-email">{user.email}</p><p>가입일 · {new Date(user.created_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</p></section><section className="card"><h2>저장된 이용 동의 내역</h2>{consents.data.length?consents.data.map(c=><p key={c.version}>문서 버전 {c.version} · {new Date(c.accepted_at).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</p>):<p>저장된 동의 기록이 없습니다. 기존 가입을 동의한 것으로 처리하지 않습니다.</p>}</section><AccountWithdrawal isAdmin={!!admin.data} verified={verified} google={!!user.identities?.some(i=>i.provider==='google')} password={!!user.identities?.some(i=>i.provider==='email')} reauthError={q.reauth==='failed'}/></div>;
}
