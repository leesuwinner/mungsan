import Link from 'next/link';
import {ArrowRight,MapPin,Navigation,X} from 'lucide-react';
import type {Place} from '@/types/domain';
import {categoryLabels,isDining} from '@/lib/admission';import {AdmissionInfo} from './AdmissionInfo';import {PlacePhoto} from './PlacePhoto';

export function SelectedPlace({place,onClose,demo}:{place:Place;onClose:()=>void;demo:boolean}){
 return <section className="selected-place" aria-label="선택한 장소">
  <button className="close" aria-label="선택 카드 닫기" onClick={onClose}><X size={20}/></button>
  <div className="selected-summary"><PlacePhoto photo={place.photo} name={place.name} compact/><div className="selected-copy"><span className="tag">{categoryLabels[place.category]}</span><h2>{place.name}</h2><p><MapPin size={15}/>{place.address}</p></div></div>
  {isDining(place)?<AdmissionInfo place={place} compact/>:<p className="selected-verification">{place.field_verified_at?'현장 확인: '+new Date(place.field_verified_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}):'현장 확인 전 · 산책 환경은 상세에서 확인해 주세요.'}</p>}
  <div className="selected-actions"><Link className="btn secondary" href={'/places/'+place.id}>상세보기<ArrowRight size={17}/></Link>{!demo&&<a className="btn" target="_blank" rel="noopener noreferrer" href={`https://map.kakao.com/link/to/${encodeURIComponent(place.name)},${place.latitude},${place.longitude}`}><Navigation size={17}/>길찾기</a>}</div>
 </section>;
}
