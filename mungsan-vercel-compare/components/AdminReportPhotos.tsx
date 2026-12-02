'use client';
import Image from 'next/image';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
type Photo={id:string;url:string;credit:string;status:string};
export function AdminReportPhotos({reportId,placeId,current,disabled}:{reportId?:string;placeId?:string;current?:string|null;disabled:boolean}){
 const [photos,setPhotos]=useState<Photo[]>([]),[selected,setSelected]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[reload,setReload]=useState(0),[checked,setChecked]=useState(false),[confirmDelete,setConfirmDelete]=useState<string|null>(null);
 const [active,setActive]=useState(current);const router=useRouter();
 useEffect(()=>{const abort=new AbortController();fetch('/api/admin/place-photos?'+new URLSearchParams(reportId?{report:reportId}:{place:placeId!}),{signal:abort.signal,cache:'no-store'}).then(async r=>{const result=await r.json();if(!r.ok)throw Error(result.error?.message||'사진을 불러오지 못했습니다.');setPhotos(result.photos);setLoaded(true);}).catch(e=>{if(!abort.signal.aborted)setMessage(e.message);});return()=>abort.abort();},[reportId,placeId,reload]);
 async function action(data:unknown,method='PATCH'){
  setBusy(true);setMessage('');try{const r=await fetch('/api/admin/place-photos',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const value=await r.json();if(!r.ok)throw Error(value.error?.message||'사진을 저장하지 못했습니다.');setMessage('사진 설정을 저장했습니다.');setConfirmDelete(null);setReload(n=>n+1);router.refresh();return true;}catch(e){setMessage((e as Error).message);return false;}finally{setBusy(false);}
 }
 return <fieldset className="report-photos admin-report-photos" disabled={disabled||busy}>
  <legend>{reportId?'첨부 사진 검토':'대표사진 관리'}</legend><p className="help">장소가 맞는지, 얼굴·차량 번호·개인정보·타인의 사진이 없는지 확인하세요. 사진을 눌러 원본 비율로 크게 볼 수 있습니다.</p>
  {message&&<p role="status">{message}</p>}{!loaded&&!message&&<p role="status">사진을 불러오고 있어요…</p>}
  {loaded&&!photos.length&&<p className="help">첨부된 제보 사진이 없습니다.</p>}
  <div className="report-photo-grid">{photos.map((photo,i)=><div key={photo.id} className="report-photo-item"><a href={photo.url} target="_blank" rel="noopener noreferrer"><Image src={photo.url} width={240} height={180} unoptimized alt={`제보 사진 ${i+1} 크게 보기`}/></a><small>{photo.credit} · {photo.id===active?'현재 대표사진':photo.status==='approved'?'검토 완료':'검토 대기'}</small><label className="photo-consent"><input type="radio" name="representative_photo" value={photo.id} checked={selected===photo.id} onChange={()=>{setSelected(photo.id);setChecked(false);}}/>대표사진으로 선택</label><button type="button" className="text-link" onClick={()=>setConfirmDelete(photo.id)}>이 사진 삭제</button></div>)}</div>
  {photos.length>0&&<><label className="photo-consent"><input type="radio" name="representative_photo" value="" checked={!selected} onChange={()=>{setSelected('');setChecked(false);}}/>{reportId?'이번 제보에서는 대표사진을 변경하지 않음':'사진 선택 안 함'}</label>{selected&&<label className="photo-consent"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)} required={!!reportId}/>사진 내용과 공개 적합성을 확인했습니다.</label>}</>}
  {confirmDelete&&<div className="notice"><p>이 사진을 삭제할까요? 대표사진이었다면 공공 API 사진으로 돌아갑니다.</p><button type="button" className="btn secondary" onClick={async()=>{if(await action({id:confirmDelete},'DELETE')){if(active===confirmDelete)setActive(null);if(selected===confirmDelete)setSelected('');}}}>삭제 확인</button><button type="button" onClick={()=>setConfirmDelete(null)}>취소</button></div>}
  {reportId?<p className="help">아래 ‘확인한 정보 저장 및 제보 승인’을 누르면 선택한 사진도 함께 반영됩니다. 나머지 사진은 자동 공개되지 않습니다.</p>:<div className="photo-admin-actions"><button type="button" className="btn" disabled={!selected||!checked||busy||disabled} onClick={async()=>{if(await action({place_id:placeId,mode:'select',photo_id:selected}))setActive(selected);}}>선택 사진을 대표로 적용</button><button type="button" className="btn secondary" onClick={async()=>{if(await action({place_id:placeId,mode:'hide'}))setActive(null);}}>현재 사진 숨기기</button><button type="button" className="btn secondary" onClick={async()=>{if(await action({place_id:placeId,mode:'api'}))setActive(null);}}>공공 API 사진으로 복원</button></div>}
  <button type="button" className="text-link" onClick={()=>{setMessage('');setReload(n=>n+1);}}>사진 다시 불러오기</button>
 </fieldset>;
}
