import {handle,json,ApiError} from '@/lib/http';import {getPlace} from '@/lib/data';import {uuid} from '@/lib/validation';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){return handle(async()=>{const {id}=await params;uuid.parse(id);const item=await getPlace(id);if(!item)throw new ApiError(404,'NOT_FOUND','공개된 장소를 찾을 수 없습니다.');return json({item});});}
