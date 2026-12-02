import {handle,json,sameOrigin} from '@/lib/http';import {sessionClient} from '@/lib/supabase';
import {clearAccountProofs} from '@/lib/account-auth';
export async function POST(req:Request){return handle(async()=>{sameOrigin(req);const {error}=await (await sessionClient()).auth.signOut();if(error)throw new Error('LOGOUT');await clearAccountProofs();return json({ok:true});});}
