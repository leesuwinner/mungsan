'use client';
import Image from 'next/image';
import {useState} from 'react';
import type {PlacePhoto as Photo} from '@/types/domain';
import {Scene} from './Scene';
export function PlacePhoto({photo,name,compact=false}:{photo?:Photo|null;name:string;compact?:boolean}){
 const [failedUrl,setFailedUrl]=useState<string|null>(null);
 const visible=photo&&photo.url!==failedUrl;
 const label=photo?.license==='Type3'?'공공누리 제3유형 · 변경금지':'공공누리 제1유형';
 return <span className={compact?'place-photo compact':'place-photo hero'}>
  <span className={`photo-frame${visible&&photo.license==='Type3'&&!compact?' original-ratio':''}`}>{visible?(photo.license==='Type3'&&!compact?<Image src={photo.url} alt={`${name} 전경`} width={1200} height={800} unoptimized style={{display:'block',width:'100%',height:'auto'}} onError={()=>setFailedUrl(photo.url)}/>:<Image src={photo.url} alt={`${name} 전경`} fill unoptimized sizes={compact?'64px':'(max-width:767px) 100vw, 500px'} style={{objectFit:'cover'}} onError={()=>setFailedUrl(photo.url)}/>):<Scene/>}</span>
  {visible&&photo.license==='Contribution'?<span className="photo-credit">사진: {photo.credit==='익명 제보'?'익명 제보':`${photo.credit} 님 제보`}</span>:visible?<span className="photo-credit">{compact?<span title={`사진: 한국관광공사 · ${label}`}>한국관광공사 · {photo.license==='Type3'?'제3유형':'제1유형'}</span>:<>사진: 한국관광공사 TourAPI · <a href={photo.url} target="_blank" rel="noopener noreferrer">원본 보기</a> · <a href={`https://www.kogl.or.kr/info/licenseType${photo.license==='Type3'?'3':'1'}.do`} target="_blank" rel="noopener noreferrer">{label}</a></>}</span>:<span className="photo-credit">{compact?'사진 없음':'장소 사진이 아닌 일러스트'}</span>}
 </span>;
}
