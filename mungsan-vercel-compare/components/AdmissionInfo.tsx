import type {Place} from '@/types/domain';
import {admissionFields,admissionSummary,basisLabels} from '@/lib/admission';
export function AdmissionInfo({place:p,compact=false}:{place:Place;compact?:boolean}){
 return <div className="admission-info"><span className="tag">{admissionSummary(p)}</span><p>{basisLabels[p.admission_basis??'unknown']}{p.admission_checked_at?' · '+new Date(p.admission_checked_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}):''}</p>{compact?<small>세부 제한은 상세에서 확인해 주세요.</small>:<><dl className="admission-facts">{admissionFields.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{p[key]||'확인 필요'}</dd></div>)}</dl><p className="policy-copy">{p.pet_policy||'반려견 입장조건의 상세 정보가 아직 없습니다.'}</p><p className="help">빈 항목은 제한 없음이 아니라 확인이 필요한 정보입니다. API·제보 확인은 매장 직접 확인과 다르며, 방문 전 매장에 최신 조건을 확인해 주세요.</p></>}</div>;
}
