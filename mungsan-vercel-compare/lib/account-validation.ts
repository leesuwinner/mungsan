import {z} from 'zod';

export const withdrawalSchema=z.object({confirmation:z.literal('회원 탈퇴'),understood:z.literal(true)}).strict();
export const reauthSchema=z.discriminatedUnion('method',[
 z.object({method:z.literal('password'),password:z.string().min(1).max(128),captcha:z.string().min(1).max(4096)}).strict(),
 z.object({method:z.literal('google')}).strict(),
]);
