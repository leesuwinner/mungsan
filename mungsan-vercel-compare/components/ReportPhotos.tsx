'use client';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {prepareReportPhoto} from '@/lib/prepare-report-photo';
type Photo={file:File;url:string};
export function ReportPhotos({disabled,onChange,onBusy}:{disabled:boolean;onChange:(files:File[])=>void;onBusy:(busy:boolean)=>void}){
 const [photos,setPhotos]=useState<Photo[]>([]),[error,setError]=useState(''),[processing,setProcessing]=useState(false);const owned=useRef(new Set<string>());const live=useRef(true);
 useEffect(()=>{live.current=true;const urls=owned.current;return()=>{live.current=false;urls.forEach(URL.revokeObjectURL);urls.clear();};},[]);
 async function add(files:File[]){
  if(files.length+photos.length>3){setError('사진은 최대 3장까지 첨부할 수 있어요.');return;}
  setError('');setProcessing(true);onBusy(true);
  try{const prepared:File[]=[];for(const f of files)prepared.push(await prepareReportPhoto(f));if(!live.current)return;
   const next=[...photos,...prepared.map(file=>{const url=URL.createObjectURL(file);owned.current.add(url);return {file,url};})];setPhotos(next);onChange(next.map(p=>p.file));
  }catch(e){if(live.current)setError(e instanceof Error?e.message:'사진을 읽지 못했습니다.');}finally{if(live.current){setProcessing(false);onBusy(false);}}
 }
 return <fieldset className="report-photos" disabled={disabled||processing}><legend>사진 첨부 <span className="help">선택 · 최대 3장</span></legend>
  <p className="help">직접 찍은 장소 사진을 보내주세요. JPG·PNG·WebP, 원본 한 장당 5MB까지 가능해요. 얼굴·차량 번호·연락처가 보이는 사진은 피해주세요.</p>
  <label className="photo-file-label">사진 선택 ({photos.length}/3)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photos.length>=3||disabled||processing} onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value='';void add(files);}}/></label>
  <div className="report-photo-grid">{photos.map((p,i)=><div className="report-photo-item" key={p.url}><Image src={p.url} alt={`첨부 사진 ${i+1}`} width={200} height={150} unoptimized/><button type="button" className="btn secondary" onClick={()=>{URL.revokeObjectURL(p.url);owned.current.delete(p.url);const next=photos.filter(x=>x!==p);setPhotos(next);onChange(next.map(x=>x.file));}}>사진 {i+1} 삭제</button></div>)}</div>
  {processing&&<p role="status">사진 크기를 조정하고 있어요…</p>}{error&&<p className="form-error" role="alert">{error}</p>}
  {!!photos.length&&<><label className="photo-consent"><input type="checkbox" name="photo_consent" required/>직접 촬영한 사진이며, 관리자 검토 후 멍산책에서 사진을 공개하고 크기·비율을 조정하는 데 동의합니다.</label><label className="photo-consent"><input type="checkbox" name="photo_credit"/>사진 출처에 내 닉네임 표시 (선택 · 로그인한 회원만 적용)</label><p className="help">미선택·비회원은 ‘익명 제보’로 표시합니다. 검토 전에는 공개되지 않아요. 사진 삭제 요청: lisuin0802@gmail.com</p></>}
 </fieldset>;
}
