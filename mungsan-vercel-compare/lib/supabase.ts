import 'server-only';
import {cache} from 'react';
import {createServerClient} from '@supabase/ssr';
import {createClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
export const configured=()=>!!(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export async function sessionClient(){
 if(!configured())throw new Error('SETUP_REQUIRED');
 const jar=await cookies();
 return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll(items){try{items.forEach(({name,value,options})=>jar.set(name,value,options));}catch{/* Server Components refresh through proxy. */}}}});
}
export function adminClient(){if(!configured()||!process.env.SUPABASE_SECRET_KEY)throw new Error('SETUP_REQUIRED');return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});}
export function publicClient(){if(!configured())throw new Error('SETUP_REQUIRED');return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}});}
export const currentUser=cache(async function currentUser(){if(!configured())return null;const {data,error}=await (await sessionClient()).auth.getUser();return error?null:data.user;});
