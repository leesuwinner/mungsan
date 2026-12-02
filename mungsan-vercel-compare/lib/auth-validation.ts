import {z} from 'zod';
const email=z.email().max(254).transform(v=>v.toLowerCase());
const captcha=z.string().min(1).max(4096);
const next=z.string().max(1000).default('/');
// Do not trim or normalize passwords.
export const newPassword=z.string().min(10).max(128);
export const passwordLoginSchema=z.object({email,password:z.string().min(1).max(128),next,captcha}).strict();
export const signupSchema=z.object({email,password:newPassword,next,captcha}).strict();
export const recoverySchema=z.object({email,captcha}).strict();
export const updatePasswordSchema=z.object({password:newPassword}).strict();
export const googleSchema=z.object({next}).strict();
