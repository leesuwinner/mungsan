import {requiredText} from './input-text';
import {z} from 'zod';
export const feedbackCategories={bug:'오류 신고',idea:'개선 제안',review:'사용 후기',other:'기타 의견'};
export const feedbackStatuses={new:'새 의견',reviewing:'확인 중',done:'처리 완료'};
export const feedbackSchema=z.object({category:z.enum(['bug','idea','review','other']),body:requiredText(10,2000),captcha:z.string().min(1).max(4096),website:z.literal('')}).strict();
export const feedbackUpdateSchema=z.object({status:z.enum(['new','reviewing','done']),expected:z.enum(['new','reviewing','done'])}).strict();
