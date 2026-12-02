import sharp from 'sharp';

export const PHOTO_CONSENT='photo-2026-11-29';
export const PHOTO_BODY_LIMIT=3_000_000;
export const PHOTO_FILE_LIMIT=800_000;

// Never trust extensions/MIME alone, preserve EXIF or accept unbounded pixel counts.
export async function normalizePhoto(bytes:Uint8Array){
 if(!bytes.length||bytes.length>PHOTO_FILE_LIMIT)throw Error('사진 용량을 줄여 다시 선택해 주세요.');
 const image=sharp(bytes,{limitInputPixels:40_000_000,failOn:'warning',animated:false});
 const meta=await image.metadata();
 if(!['jpeg','png','webp'].includes(meta.format||'')||(meta.pages??1)>1)throw Error('JPG·PNG·WebP 정지 사진만 첨부할 수 있습니다.');
 const result=await image.rotate().resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true}).jpeg({quality:80}).toBuffer();
 if(result.length>PHOTO_FILE_LIMIT)throw Error('사진 용량이 너무 큽니다. 다른 사진을 선택해 주세요.');
 return result;
}

export async function readPhotoForm(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error('입력값이 없습니다.');
 const chunks:Uint8Array[]=[];let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>PHOTO_BODY_LIMIT){await reader.cancel();throw Error('사진 전체 용량이 너무 큽니다. 사진을 다시 선택해 주세요.');}chunks.push(value);}
 const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':req.headers.get('content-type')||''}}).formData();
 if([...form.keys()].some(k=>!['payload','photos','photo_consent','photo_credit'].includes(k)))throw Error('사진 첨부 형식을 확인해 주세요.');
 const payload=form.get('payload');if(typeof payload!=='string'||payload.length>20000||form.getAll('payload').length!==1)throw Error('제보 내용을 확인해 주세요.');
 const files=form.getAll('photos');
 if(files.length<1||files.length>3||files.some(f=>typeof f==='string'||!f.size||f.size>PHOTO_FILE_LIMIT))throw Error('사진은 최대 3장까지 첨부할 수 있습니다.');
 if(form.get('photo_consent')!==PHOTO_CONSENT)throw Error('사진 제공 안내에 동의해 주세요.');
 return {input:JSON.parse(payload) as unknown,files:files as File[],showCredit:form.get('photo_credit')==='yes'};
}
