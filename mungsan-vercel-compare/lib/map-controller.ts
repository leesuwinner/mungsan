import type {Place} from '../types/domain';

type Coordinate={getLat:()=>number;getLng:()=>number};
const MAX_LEVEL=14;
const NATIONAL={south:33.05,north:38.65,west:124.5,east:132.05};
// Geographic navigation boundary. Do not paint opaque shapes over map imagery.
export type MapInstance={jump:(center:object,level:number,options:{animate:boolean})=>void;setCenter:(p:object)=>void;getCenter:()=>Coordinate;getBounds:()=>{getSouthWest:()=>Coordinate;getNorthEast:()=>Coordinate};setMaxLevel:(n:number)=>void;setDraggable:(enabled:boolean)=>void;setBounds:(b:object,top?:number,right?:number,bottom?:number,left?:number)=>void;setLevel:(n:number)=>void;getLevel:()=>number;relayout:()=>void};
type Overlay={setMap:(m:object|null)=>void};
export type Maps={CustomOverlay:new(options:object)=>Overlay;Circle:new(options:object)=>Overlay;LatLng:new(lat:number,lng:number)=>object;LatLngBounds:new()=>{extend:(p:object)=>void};Map:new(el:HTMLElement,options:object)=>MapInstance;Marker:new(options:object)=>{setMap:(m:object|null)=>void};event:{addListener:(target:object,event:string,fn:()=>void)=>void;removeListener:(target:object,event:string,fn:()=>void)=>void};load:(fn:()=>void)=>void};

export function createMapController(sdk:Maps,element:HTMLElement,onSelect:(p:Place)=>void){
 const map=new sdk.Map(element,{center:new sdk.LatLng(36.2,127.8),level:MAX_LEVEL});
 let maxLevel=MAX_LEVEL;
 let overviewCenter=map.getCenter();
 let constraining=false;
 function fitNation(){
  constraining=true;
  try{
   map.setMaxLevel(MAX_LEVEL);
   const bounds=new sdk.LatLngBounds();
   bounds.extend(new sdk.LatLng(NATIONAL.south,NATIONAL.west));
   bounds.extend(new sdk.LatLng(NATIONAL.north,NATIONAL.east));
   map.setBounds(bounds,8,8,8,8);
   maxLevel=map.getLevel();
   map.setMaxLevel(maxLevel);
   overviewCenter=map.getCenter();
   map.setDraggable(false);
  }finally{constraining=false;}
 }
 fitNation();
 function constrain(){
  if(constraining)return;
  constraining=true;
  try{
   if(map.getLevel()>maxLevel)map.setLevel(maxLevel);
   const overview=map.getLevel()===maxLevel;
   map.setDraggable(!overview);
   if(overview){
    const c=map.getCenter();
    if(Math.abs(c.getLat()-overviewCenter.getLat())>0.000001||Math.abs(c.getLng()-overviewCenter.getLng())>0.000001)map.setCenter(overviewCenter);
    return;
   }
   for(let attempt=0;attempt<8;attempt++){
    const b=map.getBounds(),sw=b.getSouthWest(),ne=b.getNorthEast(),c=map.getCenter();
    // When a viewport axis is wider than Korea, keep that axis centered; keep its center stable without covering any map imagery.
    const shift=(low:number,high:number,min:number,max:number)=>high-low>=max-min?(min+max-low-high)/2:low<min?min-low:high>max?max-high:0;
    const lat=shift(sw.getLat(),ne.getLat(),NATIONAL.south,NATIONAL.north);
    const lng=shift(sw.getLng(),ne.getLng(),NATIONAL.west,NATIONAL.east);
    if(Math.abs(lat)<0.000001&&Math.abs(lng)<0.000001)break;
    map.setCenter(new sdk.LatLng(c.getLat()+lat,c.getLng()+lng));
   }
  }finally{constraining=false;}
 }
 const boundaryEvents=['bounds_changed','zoom_changed','drag','dragend','idle'];
 boundaryEvents.forEach(event=>sdk.event.addListener(map,event,constrain));
 constrain();
 let markers:{marker:InstanceType<Maps['Marker']>;click:()=>void}[]=[];
 let signature='',selection='';
 let firstResults=true;
 let location:Overlay|null=null,accuracyCircle:Overlay|null=null;
 function clearLocation(){location?.setMap(null);accuracyCircle?.setMap(null);location=null;accuracyCircle=null;}
 function clear(){for(const {marker,click} of markers){sdk.event.removeListener(marker,'click',click);marker.setMap(null);}markers=[];}
 return {
  updatePlaces(places:Place[]){
   const next=JSON.stringify(places.map(p=>[p.id,p.latitude,p.longitude,p.name]));
   if(signature===next)return;
   signature=next;clear();
   for(const place of places){const marker=new sdk.Marker({map,position:new sdk.LatLng(place.latitude,place.longitude),title:place.name});const click=()=>onSelect(place);sdk.event.addListener(marker,'click',click);markers.push({marker,click});}
   // Only new result sets change bounds; typing, selection and closing do not.
   if(firstResults){firstResults=false;return;}
   if(places.length&&!location){const bounds=new sdk.LatLngBounds();places.forEach(p=>bounds.extend(new sdk.LatLng(p.latitude,p.longitude)));map.setBounds(bounds);constrain();}
  },
  select(place:Place|null){
   const next=place?`${place.id}:${place.latitude}:${place.longitude}`:'';
   if(next===selection)return;
   selection=next;
   if(place){map.jump(new sdk.LatLng(place.latitude,place.longitude),5,{animate:false});constrain();}
  },
  resize(){const center=map.getCenter(),level=map.getLevel(),overview=level===maxLevel;map.relayout();fitNation();if(!overview){map.jump(center,Math.min(level,maxLevel),{animate:false});}constrain();},
  zoom(delta:number){map.setLevel(Math.max(1,Math.min(maxLevel,map.getLevel()+delta)));},
  locate(latitude:number,longitude:number,accuracy:number){
   if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||!Number.isFinite(accuracy)||Math.abs(latitude)>90||Math.abs(longitude)>180||accuracy<0)throw new Error('INVALID_LOCATION');
   clearLocation();const position=new sdk.LatLng(latitude,longitude);
   // Measure after permission-dialog/viewport changes, then update center and zoom atomically.
   // Attach overlays only after the final projection is established (first fix included).
   map.relayout();map.jump(position,accuracy>1000?8:4,{animate:false});
   accuracyCircle=new sdk.Circle({map,center:position,radius:accuracy,strokeWeight:1,strokeColor:'#2774db',strokeOpacity:0.4,fillColor:'#2774db',fillOpacity:0.12});
   location=new sdk.CustomOverlay({map,position,xAnchor:0.5,yAnchor:0.5,zIndex:10,content:'<span class="current-location-dot" role="img" aria-label="내 현재 위치"></span>'});

  },
  clearLocation,
  dispose(){boundaryEvents.forEach(event=>sdk.event.removeListener(map,event,constrain));clear();clearLocation();},
 };
}
