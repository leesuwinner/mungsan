// Retry only transient failures; permission denial must never loop.
export function requestLocation(geo:Pick<Geolocation,'getCurrentPosition'>,success:PositionCallback,failure:PositionErrorCallback,active:()=>boolean){
 const attempt=(retry:boolean)=>geo.getCurrentPosition(p=>{if(active())success(p);},e=>{
  if(!active())return;
  if(e.code!==1&&!retry)attempt(true);else failure(e);
 },{enableHighAccuracy:!retry,timeout:retry?15000:20000,maximumAge:retry?0:30000});
 attempt(false);
}
