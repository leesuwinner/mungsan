import type {Place} from '../types/domain';
export const categoryLabels={park:'공원',trail:'산책로',restaurant:'음식점',cafe:'카페'};
export const areaLabels={unknown:'동반 범위 확인 필요',indoor:'실내 동반 가능',outdoor:'야외·테라스만 가능',conditional:'일부 구역·조건부 가능',unavailable:'동반 불가'};
export const basisLabels={unknown:'입장조건 확인 필요',public_api:'공공 API 자료 확인',user_report:'이용자 제보 검토',venue:'매장 직접 확인'};
export const isDining=(p:Pick<Place,'category'>)=>p.category==='restaurant'||p.category==='cafe';
export const admissionFields=[['admission_weight','몸무게 제한'],['admission_breed','견종 제한'],['admission_count','마릿수 제한'],['admission_equipment','목줄·이동장 등 준비사항']] as const;
export function admissionSummary(p:Place){return areaLabels[p.admission_area??'unknown'];}
