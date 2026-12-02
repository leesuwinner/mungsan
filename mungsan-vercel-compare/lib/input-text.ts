import {z} from 'zod';
export const cleanInputText=(v:string)=>v.replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').trim();
export const requiredText=(min:number,max:number)=>z.string({error:'내용을 입력해 주세요.'}).transform(cleanInputText).pipe(z.string().min(min,`공백을 제외하고 ${min}자 이상 입력해 주세요.`).max(max,`${max}자 이하로 입력해 주세요.`));
export const emptyToNull=(v:unknown)=>typeof v==='string'&&!cleanInputText(v)?null:v;
