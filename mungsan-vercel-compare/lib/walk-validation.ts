import {z} from 'zod';
import {requiredText} from './input-text';
const text=(min:number,max:number)=>requiredText(min,max).refine(v=>! /^(null|undefined|["'\s]+)$/i.test(v),'의미 있는 내용을 입력해 주세요.');
export const regions=['서울','경기','인천','부산','대구','대전','광주','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'] as const;
export const reportReasons=['광고·스팸','허위 모임','부적절한 내용','괴롭힘·안전 문제','기타'] as const;
export const chatUrl=z.string().trim().max(200).refine(v=>!v||/^https:\/\/open\.kakao\.com\/o\/[a-zA-Z0-9]+$/.test(v),'카카오 오픈채팅 주소를 확인해 주세요.');
export const meetupInput=z.object({title:text(2,70),region:z.enum(regions),place:text(2,70),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),capacity:z.coerce.number().int().min(2).max(10),dog:text(1,20),description:text(20,2000),weight:z.enum(['제한 없음','10kg 이하','10~25kg','25kg 이상']),temperament:z.enum(['낯가림 있어도 괜찮아요','친구를 좋아해요','거리를 두고 걸어요']),pace:z.enum(['천천히','보통','활기차게']),breed:text(1,30),age:z.enum(['상관없음','20대','30대','40대','50대 이상']),gender:z.enum(['상관없음','여성','남성']),chatUrl});
const id=z.string().uuid();
export const commandInput=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),data:meetupInput}),
 z.object({action:z.literal('update'),id,data:meetupInput.omit({chatUrl:true}).extend({revision:z.coerce.number().int().positive()})}),
 z.object({action:z.literal('delete'),id}),
 z.object({action:z.literal('apply'),id,data:z.object({dog:text(1,20),message:text(10,500)})}),
 ...(['approve','reject','withdraw'] as const).map(action=>z.object({action:z.literal(action),id})),
 z.object({action:z.literal('close'),id,data:z.object({closed:z.boolean()})}),
 z.object({action:z.literal('chat'),id,data:z.object({chatUrl})}),
 z.object({action:z.literal('report'),id,data:z.object({reason:z.enum(reportReasons),description:z.string().trim().max(1000)}).refine(d=>d.reason!=='기타'||text(10,1000).safeParse(d.description).success,'기타 사유를 10자 이상 입력해 주세요.')}),
 ...(['moderate','resolve'] as const).map(action=>z.object({action:z.literal(action),id,data:z.object({action:z.enum(['hide','restore','cancel','dismiss']),note:text(10,1000)})})),
 z.object({action:z.literal('read'),id:id.optional()})
]);
export type MeetupInfo=z.infer<typeof meetupInput>;
export type WalkMeetup={id:string;host_id:string;host:string;info:Omit<MeetupInfo,'chatUrl'>;capacity:number;starts_at:string;closed:boolean;hidden:boolean;cancelled:boolean;members:number;deleted_at:string|null;revision:number};
export type WalkApplication={id:string;meetup_id:string;user_id:string;nickname:string;dog:string;message:string;status:'pending'|'approved'|'rejected'|'withdrawn'};
export type WalkReport={id:string;meetup_id:string;reporter_id:string;nickname:string;reason:string;description:string;status:string;action:string|null;note:string|null};
export type WalkNotice={id:string;meetup_id:string|null;title:string;body:string;read:boolean};
export type WalkAudit={id:string;meetup_id:string;actor_id:string;nickname:string;action:string;note:string;created_at:string};
export type WalkState={userId:string|null;nickname:string|null;isAdmin:boolean;meetups:WalkMeetup[];applications:WalkApplication[];reports:WalkReport[];notices:WalkNotice[];audit:WalkAudit[]};
