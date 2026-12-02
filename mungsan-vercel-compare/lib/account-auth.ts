import 'server-only';
import {cookies} from 'next/headers';
import {signProof,readProof} from './signed-proof';

const recentName='mungsan-recent-auth',challengeName='mungsan-account-reauth';
function secret(){if(!process.env.RATE_LIMIT_SECRET)throw Error('SETUP_REQUIRED');return process.env.RATE_LIMIT_SECRET;}
const options=()=>({httpOnly:true,secure:process.env.APP_ORIGIN?.startsWith('https://')??false,sameSite:'lax' as const,path:'/'});
function sessionId(token:string){try{const sid=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).session_id;return typeof sid==='string'&&sid?sid:null;}catch{return null;}}
// Only fresh password authentication or a bound OAuth exchange may issue this proof.
export async function markRecentAuth(userId:string,token:string){const sid=sessionId(token);if(!sid)throw Error('REAUTH_SESSION');(await cookies()).set(recentName,signProof({purpose:'withdrawal',userId,sid,exp:Date.now()+300000},secret()),{...options(),maxAge:300});}
export async function recentAuth(userId:string,token:string){const proof=readProof((await cookies()).get(recentName)?.value,secret()),sid=sessionId(token);return !!sid&&proof?.purpose==='withdrawal'&&proof.userId===userId&&proof.sid===sid;}
export async function beginGoogleReauth(userId:string){const jar=await cookies();jar.delete(recentName);jar.set(challengeName,signProof({purpose:'account-reauth',userId,exp:Date.now()+600000},secret()),{...options(),maxAge:600});}
export async function completeGoogleReauth(userId:string,token:string){const jar=await cookies(),proof=readProof(jar.get(challengeName)?.value,secret());jar.delete(challengeName);jar.delete(recentName);if(proof?.purpose!=='account-reauth'||proof.userId!==userId)return false;await markRecentAuth(userId,token);return true;}
export async function clearAccountProofs(){const jar=await cookies();jar.delete(recentName);jar.delete(challengeName);}
