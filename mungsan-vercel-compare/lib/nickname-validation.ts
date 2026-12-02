import {z} from 'zod';
export const nicknameSchema=z.string().transform(v=>v.normalize('NFKC').trim()).pipe(z.string().regex(/^[가-힣A-Za-z0-9_]{2,16}$/,'닉네임은 한글·영문·숫자·밑줄로 2~16자 입력해 주세요.')).refine(v=>!['관리자','운영자','멍산책','admin','administrator','moderator','null','undefined'].includes(v.toLowerCase())&&!/^익명[0-9]*$/.test(v),'사용할 수 없는 닉네임입니다.');
export const nicknameInput=z.object({nickname:nicknameSchema,next:z.string().max(1000).optional()}).strict();
