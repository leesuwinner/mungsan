import 'server-only';
import {PAGE_SIZE,searchTerm,type PlaceQuery} from './place-query';
import {withPlacePhoto} from './place-photos';
import {configured,publicClient} from './supabase';
import type {Place,Post} from '@/types/domain';
export const demo=()=>!configured()&&process.env.DEMO_MODE==='true';
export const demoPlaces:Place[]=[{id:'00000000-0000-4000-8000-000000000001',name:'샘플 산책길 · 실제 장소 아님',address:'서울시 · 화면 확인용 가상 장소',latitude:37.5665,longitude:126.978,category:'trail',shade:null,grass:null,slope:null,surface:null,facilities:null,pet_policy:null,source_type:'manual',source_url:null,source_external_id:null,source_checked_at:null,field_verified_at:null,status:'published',created_at:'',updated_at:''}];
export async function listPlaces(q='',bbox:number[]|null=null,options:PlaceQuery={page:1,category:'all',region:'',scope:'walk'}){
 const {page,category,region,scope}=options;
 if(!configured()){
  const items=demo()?demoPlaces.filter(p=>(scope==='walk')&&p.name.includes(q)&&(category==='all'||p.category===category)&&(!region||p.address.startsWith(region))):[];
  return {items,total:items.length,page,pageSize:PAGE_SIZE,mode:demo()?'demo':'setup'};
 }
 let query=publicClient().from('places').select('*',{count:'exact'}).eq('status','published').order('name').order('id');
 query=query.in('category',scope==='dining'?['restaurant','cafe']:['park','trail']);
 const term=searchTerm(q);
 if(term)query=query.or(`name.ilike.%${term}%,address.ilike.%${term}%`);
 if(region)query=query.like('address',region+' %');
 if(category!=='all')query=query.eq('category',category);
 if(bbox)query=query.gte('longitude',bbox[0]).gte('latitude',bbox[1]).lte('longitude',bbox[2]).lte('latitude',bbox[3]);
 const {data,error,count}=await query.range((page-1)*PAGE_SIZE,page*PAGE_SIZE-1);
 if(error)throw new Error('PLACES_READ');
 return {items:(data as Place[]).map(withPlacePhoto),total:count??0,page,pageSize:PAGE_SIZE,mode:'live'};
}
export async function getPlace(id:string):Promise<Place|null>{if(!configured())return demo()?demoPlaces.find(p=>p.id===id)||null:null;const {data,error}=await publicClient().from('places').select('*').eq('id',id).eq('status','published').maybeSingle();if(error)throw new Error('PLACE_READ');return data?withPlacePhoto(data):null;}
export async function getPosts(id:string):Promise<Post[]>{if(!configured())return [];const {data,error}=await publicClient().from('posts').select('id,place_id,author_id,author_name,type,title,body,status,created_at').eq('place_id',id).eq('status','published').order('created_at',{ascending:false}).limit(100);if(error)throw new Error('POST_READ');return data;}


