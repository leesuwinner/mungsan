// Browser-only; the server independently decodes and strips metadata again.
export async function prepareReportPhoto(file:File):Promise<File>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('JPG·PNG·WebP 사진을 선택해 주세요. HEIC 사진은 JPG로 변환해 주세요.');
 if(file.size>5*1024*1024)throw Error('원본 사진은 한 장당 5MB 이하로 선택해 주세요.');
 const bitmap=await createImageBitmap(file);
 try{
  if(bitmap.width*bitmap.height>40_000_000)throw Error('사진 해상도가 너무 큽니다. 크기를 줄여 주세요.');
  const ratio=Math.min(1,1280/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('사진을 준비하지 못했습니다.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.82,.65,.45]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob&&blob.size<=750000)return new File([blob],'photo.jpg',{type:'image/jpeg'});}
  throw Error('사진 용량이 너무 큽니다. 다른 사진을 선택해 주세요.');
 }finally{bitmap.close();}
}
