'use client';
import {useState} from 'react';
import {reportRegions} from '@/lib/report-location';

export function ReportLocationFields(){
 const [region,setRegion]=useState('');
 const [district,setDistrict]=useState('');
 const districts=reportRegions[region]??[];
 return <fieldset className="report-location"><legend>위치 <b>*</b></legend>
  <div className="report-region-grid">
   <label>시·도<select name="location_region" required value={region} onChange={e=>{const next=e.target.value;setRegion(next);const options=reportRegions[next]??[];setDistrict(options.length===1?options[0]:'');}}><option value="">시·도 선택</option>{Object.keys(reportRegions).map(name=><option key={name}>{name}</option>)}</select></label>
   <label>시·군·구<select name="location_district" required value={district} disabled={!region} onChange={e=>setDistrict(e.target.value)}><option value="">{region?'시·군·구 선택':'시·도 먼저 선택'}</option>{districts.map(name=><option key={name}>{name}</option>)}</select></label>
  </div>
  <label>상세주소 또는 위치 설명<input name="location_detail" required maxLength={160} placeholder="예: 서울숲 3번 출입구 근처" aria-describedby="report-location-help"/></label>
  <p className="help" id="report-location-help">도로명주소를 몰라도 출입구나 주변 건물 등 찾을 수 있는 위치를 적어주세요.</p>
 </fieldset>;
}
