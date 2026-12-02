export type LinkIntent={href:string;currentUrl:string;button:number;modified:boolean;target:string|null;download:boolean};

// Preserve new tabs, downloads, external URLs and in-page anchors.
export function resumeDestination(intent:LinkIntent):string|null{
  if(intent.button!==0||intent.modified||intent.download||(intent.target&&intent.target!=='_self'))return null;
  try{
    const current=new URL(intent.currentUrl);
    const next=new URL(intent.href,current);
    if(!['http:','https:'].includes(next.protocol)||next.origin!==current.origin)return null;
    if(next.hash&&next.pathname===current.pathname&&next.search===current.search)return null;
    return next.href;
  }catch{return null;}
}
