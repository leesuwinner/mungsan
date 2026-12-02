import {reportLocationSchema,formatReportLocation} from './report-location';
import {requiredText,emptyToNull} from './input-text';
import {z} from 'zod';
const text=requiredText;
export const uuid=z.uuid();
export const reportSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('new'),suggested_category:z.enum(['park','trail','restaurant','cafe']).default('park'),suggested_name:text(1,100),suggested_location:text(1,200),location_parts:reportLocationSchema.optional(),body:text(10,1000),captcha:text(1,4096),website:z.literal('').optional()}).strict().transform(v=>({...v,suggested_location:v.location_parts?formatReportLocation(v.location_parts):v.suggested_location})),
 z.object({type:z.literal('correction'),place_id:uuid,body:text(10,1000),captcha:text(1,4096),website:z.literal('').optional()}).strict()
]);
export const postSchema=z.object({type:z.enum(['review','question']),title:text(1,80),body:text(10,2000)}).strict();
export const flagSchema=z.object({reason:text(5,1000)}).strict();
const optionalText=(max:number)=>z.preprocess(emptyToNull,text(1,max).nullable());
const optionalFact=optionalText(200);
export const placeSchema=z.object({name:text(1,100),address:text(1,200),latitude:z.number().min(-90).max(90),longitude:z.number().min(-180).max(180),category:z.enum(['park','trail','restaurant','cafe']),shade:optionalFact,grass:optionalFact,slope:optionalFact,surface:optionalFact,facilities:z.array(text(1,100)).max(20).nullable(),pet_policy:optionalText(2000),admission_area:z.enum(['unknown','indoor','outdoor','conditional','unavailable']).default('unknown'),admission_basis:z.enum(['unknown','public_api','user_report','venue']).default('unknown'),admission_checked_at:z.iso.datetime().nullable().default(null),admission_weight:optionalFact.default(null),admission_breed:optionalFact.default(null),admission_count:optionalFact.default(null),admission_equipment:optionalText(500).default(null),source_type:z.enum(['manual','public_api']),source_url:z.preprocess(emptyToNull,z.url().refine(v=>/^https?:\/\//.test(v)).nullable()),source_external_id:optionalText(100),source_checked_at:z.iso.datetime().nullable(),field_verified_at:z.iso.datetime().nullable(),status:z.enum(['pending','published','archived'])}).strict().refine(p=>p.admission_basis==='unknown'||!!p.admission_checked_at,{message:'입장조건 확인 근거에는 확인일이 필요합니다.'});
export const reviewSchema=z.object({action:z.enum(['approve','reject']),place:placeSchema.optional(),photo_id:uuid.optional()}).strict().refine(v=>v.action==='reject'||!!v.place,{message:'승인할 장소 정보를 입력해 주세요.'});
export function safeNext(value:string|null|undefined){if(!value||!value.startsWith('/')||value.startsWith('//')||/[\\\r\n\u0000]/.test(value))return '/';try{const u=new URL(value,'https://local.invalid');return u.origin==='https://local.invalid'?u.pathname+u.search:'/';}catch{return '/';}}
export function canDelete(author:string,user:string){return author===user;}
export function parseBbox(raw:string|null){if(!raw)return null;const a=raw.split(',').map(Number);if(a.length!==4||a.some(n=>!Number.isFinite(n))||a[0]<-180||a[2]>180||a[1]<-90||a[3]>90||a[0]>=a[2]||a[1]>=a[3])throw new Error('INVALID_BBOX');return a;}
