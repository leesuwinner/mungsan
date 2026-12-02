import {z} from 'zod';
import regionData from './report-regions.json';
import {requiredText} from './input-text';

export const reportRegions:Record<string,string[]>=regionData;
export type ReportLocation={region:string;district:string;detail:string};
export function formatReportLocation({region,district,detail}:ReportLocation){
 return [region,district===region?'':district,detail].filter(Boolean).join(' ');
}
export const reportLocationSchema=z.object({
 region:requiredText(1,30),district:requiredText(1,40),detail:requiredText(1,160).refine(v=>!['null','undefined','""',"''"].includes(v.toLowerCase()),'상세주소 또는 위치 설명을 입력해 주세요.'),
}).strict().superRefine((value,ctx)=>{
 if(!Object.hasOwn(reportRegions,value.region)||!reportRegions[value.region].includes(value.district))ctx.addIssue({code:'custom',path:['district'],message:'시·도에 맞는 시·군·구를 선택해 주세요.'});
 if(formatReportLocation(value).length>200)ctx.addIssue({code:'custom',path:['detail'],message:'전체 위치는 200자 이하로 입력해 주세요.'});
});
