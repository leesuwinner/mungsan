import type {Place} from '../types/domain';
export type Origin={latitude:number;longitude:number};
export function distanceMeters(a:Origin,b:Origin){
 const rad=Math.PI/180,dlat=(b.latitude-a.latitude)*rad,dlng=(b.longitude-a.longitude)*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin(dlng/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function nearest(items:Place[],origin:Origin){return items.filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)).slice().sort((a,b)=>distanceMeters(origin,a)-distanceMeters(origin,b)||a.id.localeCompare(b.id));}
export function distanceLabel(m:number){return m<1000?`${Math.round(m/10)*10}m`:`${(m/1000).toFixed(1)}km`;}
// Fetch every matching public page before sorting, never only the visible 50.
// No user coordinates are included in these requests or persisted.
export async function allMatching(params:URLSearchParams,signal:AbortSignal):Promise<Place[]>{
 const read=async(page:number)=>{const p=new URLSearchParams(params);p.set('page',String(page));const r=await fetch('/api/places?'+p,{signal});if(!r.ok)throw new Error('READ');return r.json();};
 const first=await read(1),items:Place[]=[...first.items];
 const pages=Math.ceil(first.total/50);
 for(let page=2;page<=pages;page+=4){const batch=await Promise.all(Array.from({length:Math.min(4,pages-page+1)},(_,i)=>read(page+i)));for(const data of batch)items.push(...data.items);}
 return [...new Map(items.map(p=>[p.id,p])).values()];
}
