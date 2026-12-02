'use client';
import {useEffect,useRef,useState} from 'react';import {MapPin,RotateCw,Plus,Minus,LocateFixed} from 'lucide-react';import type {Place} from '@/types/domain';import {Scene} from './Scene';
import {requestLocation} from '@/lib/geolocation';
import type {Origin} from '@/lib/nearby';
import {createMapController,type Maps} from '@/lib/map-controller';
declare global{interface Window{kakao?:{maps:Maps}}}
let pending:Promise<Maps>|null=null;
function load(key:string):Promise<Maps>{if(pending)return pending;pending=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey='+encodeURIComponent(key);s.async=true;const timer=setTimeout(()=>{pending=null;s.remove();reject(new Error('TIMEOUT'));},12000);s.onload=()=>{if(!window.kakao){clearTimeout(timer);pending=null;reject(new Error('SDK'));return;}window.kakao.maps.load(()=>{clearTimeout(timer);resolve(window.kakao!.maps);});};s.onerror=()=>{clearTimeout(timer);pending=null;s.remove();reject(new Error('SDK'));};document.head.appendChild(s);});return pending;}
export function KakaoMap({places,selected,onSelect,onLocation,onNotice}:{places:Place[];selected:Place|null;onSelect:(p:Place)=>void;onLocation:(value:Origin|null)=>void;onNotice:(value:string)=>void}){const el=useRef<HTMLDivElement>(null);const [error,setError]=useState(false);const [retry,setRetry]=useState(0);const key=process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
const controller=useRef<ReturnType<typeof createMapController>|null>(null);
const [ready,setReady]=useState(0);
const [locating,setLocating]=useState(false),[hasLocation,setHasLocation]=useState(false);
const setLocationNote=onNotice;
const locationRequest=useRef(0);
useEffect(()=>()=>{locationRequest.current++;},[]);
function locate(){
 if(locating||!controller.current)return;
 if(!navigator.geolocation){setLocationNote('이 브라우저는 위치 확인을 지원하지 않아요.');return;}
 const request=++locationRequest.current;setLocating(true);setLocationNote('위치 사용을 허용해 주세요. 현재 위치를 확인하고 있어요.');
 requestLocation(navigator.geolocation,position=>{
  if(request!==locationRequest.current||!controller.current)return;
  try{controller.current.locate(position.coords.latitude,position.coords.longitude,position.coords.accuracy);setHasLocation(true);onLocation({latitude:position.coords.latitude,longitude:position.coords.longitude});setLocationNote(`현재 위치 · 약 ${Math.ceil(position.coords.accuracy)}m 오차. 이동 후에는 내 위치를 다시 눌러 주세요.`);}catch{setLocationNote('위치 정보를 표시하지 못했어요. 다시 시도해 주세요.');}
  setLocating(false);
 },error=>{if(request!==locationRequest.current)return;setLocating(false);setLocationNote(error.code===1?'위치 권한이 꺼져 있어요. 브라우저 사이트 설정에서 위치를 허용해 주세요.':error.code===3?'위치 확인 시간이 초과됐어요. 잠시 후 다시 눌러 주세요.':'현재 위치를 찾지 못했어요. 기기 위치 설정과 연결 상태를 확인해 주세요.');},()=>request===locationRequest.current);
}

const selectRef=useRef(onSelect);
useEffect(()=>{selectRef.current=onSelect;},[onSelect]);
useEffect(()=>{
 if(!key||!el.current)return;
 let alive=true;let observer:ResizeObserver|undefined;
 const element=el.current;
 load(key).then(sdk=>{
  if(!alive)return;
  const instance=createMapController(sdk,element,p=>selectRef.current(p));
  controller.current=instance;
  observer=new ResizeObserver(()=>instance.resize());observer.observe(element);
  setReady(n=>n+1);
 }).catch(()=>{if(alive)setError(true);});
 return()=>{alive=false;observer?.disconnect();controller.current?.dispose();controller.current=null;element.replaceChildren();};
},[key,retry]);
useEffect(()=>{controller.current?.updatePlaces(places);},[places,ready]);
useEffect(()=>{controller.current?.select(selected);},[selected,ready]);
return <div className="map-canvas">{key&&!error?<div ref={el} className="live-map" aria-label="전국 동반 장소 지도"/>:<><div className="map-scene"><Scene/></div><div className="map-status"><span className="round-icon"><MapPin/></span><h2>{error?'지도를 불러오지 못했어요':'산책 지도를 준비하고 있어요'}</h2><p>{error?'네트워크와 지도 연결 상태를 확인해 주세요.':'카카오 지도 연결 후 공개된 공원·산책 장소를 표시합니다.'}</p>{error&&<button className="btn secondary" onClick={()=>{setError(false);setRetry(n=>n+1);}}><RotateCw size={16}/>다시 시도</button>}<small>배경은 실제 지도가 아닌 일러스트입니다.</small></div></>}{key&&!error&&<div className="map-location"><button type="button" className="location-button" disabled={!ready||locating} onClick={locate} aria-describedby="location-notice"><LocateFixed size={18}/>{locating?'확인 중…':'내 위치'}</button>{hasLocation&&<button type="button" className="location-clear" onClick={()=>{locationRequest.current++;controller.current?.clearLocation();setHasLocation(false);onLocation(null);setLocating(false);setLocationNote('위치 표시를 지웠어요.');}}>표시 지우기</button>}</div>}
{key&&!error&&<div className="map-zoom" aria-label="지도 확대 축소"><button type="button" aria-label="지도 확대" onClick={()=>controller.current?.zoom(-1)}><Plus size={20}/></button><button type="button" aria-label="지도 축소" onClick={()=>controller.current?.zoom(1)}><Minus size={20}/></button></div>}</div>;}
