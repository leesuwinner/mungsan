import 'server-only';
import {adminClient} from './supabase';import {safeNext} from './validation';
export async function nicknameDestination(id:string,next:string){const destination=safeNext(next);if(destination==='/reset-password'||destination==='/account'||destination.startsWith('/account?'))return destination;const {data,error}=await adminClient().from('profiles').select('nickname_set').eq('user_id',id).maybeSingle();if(error)throw new Error('NICKNAME_LOOKUP');return data?.nickname_set?destination:'/nickname?next='+encodeURIComponent(destination.startsWith('/nickname')?'/':destination);}
