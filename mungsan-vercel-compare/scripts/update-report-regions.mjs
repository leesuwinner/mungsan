// Official TourAPI legal-district snapshot; the key never enters the client bundle.
import {writeFile} from 'node:fs/promises';
try {
 const key=process.env.TOUR_API_SERVICE_KEY;
 if(!key)throw new Error('Missing key');
 const url=new URL('https://apis.data.go.kr/B551011/KorPetTourService2/ldongCode2');
 url.search=new URLSearchParams({serviceKey:key,MobileOS:'ETC',MobileApp:'Mungsan',_type:'json',numOfRows:'1000',pageNo:'1',lDongListYn:'Y'});
 const response=await fetch(url,{signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error('HTTP');
 const {response:data}=await response.json();
 const rows=data?.body?.items?.item;
 if(!['00','0000'].includes(data?.header?.resultCode)||!Array.isArray(rows)||rows.length!==Number(data.body.totalCount)||rows.length<200)throw new Error('Incomplete data');
 const regions={};
 for(const row of rows){
  if(!row.lDongRegnNm||!row.lDongSignguNm)throw new Error('Missing name');
  (regions[row.lDongRegnNm]??=new Set()).add(row.lDongSignguNm);
 }
 const sorted=Object.fromEntries(Object.entries(regions).sort(([a],[b])=>a.localeCompare(b,'ko')).map(([name,districts])=>[name,[...districts].sort((a,b)=>a.localeCompare(b,'ko'))]));
 await writeFile(new URL('../lib/report-regions.json',import.meta.url),JSON.stringify(sorted,null,2)+'\n');
 console.log(`Saved ${Object.keys(sorted).length} regions / ${rows.length} districts.`);
}catch{console.error('Region refresh failed; existing snapshot preserved. Request URL and credentials omitted.');process.exitCode=1;}
