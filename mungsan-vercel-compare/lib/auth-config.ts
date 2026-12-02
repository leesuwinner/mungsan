import 'server-only';
import {configured} from './supabase';
export async function googleAvailable(){
 if(!configured())return false;
 try{const res=await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,{headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!},next:{revalidate:300},signal:AbortSignal.timeout(5000)});return res.ok&&(await res.json()).external?.google===true;}catch{return false;}
}
