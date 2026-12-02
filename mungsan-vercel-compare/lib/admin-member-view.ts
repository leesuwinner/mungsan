import type {User} from '@supabase/supabase-js';
export const MEMBERS_PAGE_SIZE=20;
export function memberPage(value:string|string[]|undefined){
  if(typeof value!=='string'||!/^\d+$/.test(value))return 1;
  const page=Number(value);return Number.isSafeInteger(page)&&page>=1&&page<=10000?page:1;
}
export function memberSummary(user:User,isAdmin:boolean,consented:boolean){
  return {id:user.id,email:user.email??null,createdAt:user.created_at,lastSignInAt:user.last_sign_in_at??null,emailConfirmed:!!user.email_confirmed_at,isAdmin,consented,bannedUntil:user.banned_until??null};
}
export function memberDate(value:string|null|undefined){
  if(!value)return '기록 없음';
  const date=new Date(value);return Number.isNaN(date.getTime())?'기록 없음':date.toLocaleString('ko-KR',{timeZone:'Asia/Seoul'});
}
