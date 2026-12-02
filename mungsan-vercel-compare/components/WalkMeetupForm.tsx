'use client';
import Link from 'next/link';
import type {FormEvent} from 'react';
import {regions,type WalkMeetup} from '@/lib/walk-validation';

export function WalkMeetupForm({meetup,busy,onSave}:{meetup?:WalkMeetup;busy:boolean;onSave:(data:Record<string,FormDataEntryValue>)=>Promise<void>}){
 const info=meetup?.info;
 const select=(name:string,title:string,values:readonly string[],value?:string)=><label>{title}<select name={name} defaultValue={value}>{values.map(v=><option key={v}>{v}</option>)}</select></label>;
 const choices=(name:string,title:string,values:string[],value?:string)=><fieldset className="choices"><legend>{title}</legend><div>{values.map((v,i)=><label key={v}><input type="radio" name={name} value={v} defaultChecked={value?value===v:i===0}/><span>{v}</span></label>)}</div></fieldset>;
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();await onSave(Object.fromEntries(new FormData(e.currentTarget)));}
 return <section className="compose"><Link className="back" href={meetup?`/community/${meetup.id}`:'/community'}>← {meetup?'모임으로 돌아가기':'모임 목록'}</Link><span className="eyebrow">MAKE A LITTLE PROMISE</span><h1>{meetup?'산책 약속 수정하기':'우리 동네 산책을 제안해요'}</h1>
 {meetup&&<p className="edit-help">변경 내용을 저장하면 대기·승인된 신청자의 소식함에 알림이 전달돼요. 확정된 인원보다 정원을 줄일 수 없어요.</p>}
 <form onSubmit={submit}><fieldset disabled={busy} className="walk-fields">
 {meetup&&<input type="hidden" name="revision" value={meetup.revision}/>}
 <section className="form-section"><h2>01 어디서, 언제 걸을까요?</h2><label>모임 제목<input name="title" required minLength={2} maxLength={70} defaultValue={info?.title}/></label>
 <div className="form-grid">{select('region','지역',regions,info?.region)}<label>산책 장소<input name="place" required minLength={2} maxLength={70} defaultValue={info?.place}/></label><label>날짜<input name="date" type="date" required defaultValue={info?.date}/></label><label>시간 (한국시간)<input name="time" type="time" required defaultValue={info?.time??'10:00'}/></label><label>모집 인원 (모집자 포함)<select name="capacity" defaultValue={meetup?.capacity??4}>{Array.from({length:9},(_,i)=><option key={i} value={i+2} disabled={!!meetup&&i+2<meetup.members}>{i+2}명</option>)}</select></label><label>반려견 이름<input name="dog" required maxLength={20} defaultValue={info?.dog}/></label></div></section>
 <section className="form-section"><h2>02 어떤 친구들과 함께할까요?</h2>{choices('weight','반려견 몸무게',['제한 없음','10kg 이하','10~25kg','25kg 이상'],info?.weight)}{choices('temperament','편안한 성향',['낯가림 있어도 괜찮아요','친구를 좋아해요','거리를 두고 걸어요'],info?.temperament)}{choices('pace','산책 속도',['천천히','보통','활기차게'],info?.pace)}<details open={!!meetup}><summary>추가 희망 조건 (선택)</summary>{select('breed','희망 견종',['상관없음','소형견 친구','중대형견 친구','믹스견 친구','푸들','말티즈','리트리버','진돗개'],info?.breed)}{choices('age','견주 희망 연령대',['상관없음','20대','30대','40대','50대 이상'],info?.age)}{choices('gender','견주 희망 성별',['상관없음','여성','남성'],info?.gender)}</details></section>
 <section className="form-section"><h2>03 산책을 소개해 주세요</h2><label>산책 소개<textarea name="description" required minLength={20} maxLength={2000} rows={7} defaultValue={info?.description}/></label>{!meetup&&<label>카카오 오픈채팅 링크 (선택)<input name="chatUrl" type="url" placeholder="https://open.kakao.com/o/…"/></label>}<p className="help">{meetup?'연락방 링크는 유지됩니다. 변경하려면 모임 상세의 연락방 변경을 이용하세요.':'연락방 링크는 모집자와 승인된 참여자에게만 제공됩니다.'} 소개에는 연락처·집 주소를 적지 마세요.</p><label className="check"><input type="checkbox" required/>공개된 장소에서 만나고 서로의 산책 약속을 지킬게요.</label></section>
 <div className="form-bottom"><Link className="button" href={meetup?`/community/${meetup.id}`:'/community'}>취소</Link><button disabled={busy} className="button primary">{busy?'저장 중…':meetup?'변경 내용 저장':'산책 제안 등록하기'}</button></div></fieldset></form></section>;
}
