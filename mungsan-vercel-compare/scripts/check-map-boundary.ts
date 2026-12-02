import assert from 'node:assert/strict';
import {createMapController,type Maps} from '../lib/map-controller';
class Point{constructor(public lat:number,public lng:number){}getLat(){return this.lat;}getLng(){return this.lng;}}
class Bounds{points:Point[]=[];extend(p:Point){this.points.push(p);}}
const listeners=new Map<string,Set<()=>void>>();
let instance:FakeMap;
class FakeMap{
 center=new Point(36,128);level=12;max=14;aspect=1;draggable=true;
 setDraggable(enabled:boolean){this.draggable=enabled;}
 constructor(){
 // eslint-disable-next-line @typescript-eslint/no-this-alias -- expose the SDK mock for interaction assertions
 instance=this;}
 getCenter(){return this.center;}getLevel(){return this.level;}
 setMaxLevel(n:number){this.max=n;}
 setLevel(n:number){this.level=Math.min(n,this.max);this.emit();}
 setCenter(p:Point){this.center=p;this.emit();}
 getBounds(){const d=2**(this.level-12);return {getSouthWest:()=>new Point(this.center.lat-3*d,this.center.lng-4*d*this.aspect),getNorthEast:()=>new Point(this.center.lat+3*d,this.center.lng+4*d*this.aspect)};}
 emit(){listeners.get('bounds_changed')?.forEach(fn=>fn());}
 relayout(){}setBounds(b:Bounds){
 const lat=b.points.map(p=>p.lat),lng=b.points.map(p=>p.lng);
 this.center=new Point((Math.min(...lat)+Math.max(...lat))/2,(Math.min(...lng)+Math.max(...lng))/2);
 this.level=1;
 while(this.level<this.max){const bounds=this.getBounds();if(bounds.getSouthWest().getLat()<=Math.min(...lat)&&bounds.getNorthEast().getLat()>=Math.max(...lat)&&bounds.getSouthWest().getLng()<=Math.min(...lng)&&bounds.getNorthEast().getLng()>=Math.max(...lng))break;this.level++;}
 this.emit();
 }jump(p:Point,n:number){this.level=n;this.setCenter(p);}
}
class Overlay{setMap(){}}
const sdk={Map:FakeMap,LatLng:Point,LatLngBounds:Bounds,Marker:Overlay,CustomOverlay:Overlay,Circle:Overlay,event:{addListener:(_t:object,event:string,fn:()=>void)=>{if(!listeners.has(event))listeners.set(event,new Set());listeners.get(event)!.add(fn);},removeListener:(_t:object,event:string,fn:()=>void)=>listeners.get(event)?.delete(fn)}} as unknown as Maps;
const controller=createMapController(sdk,{} as HTMLElement,()=>{});
function assertNation(){const b=instance!.getBounds();assert.ok(b.getSouthWest().getLat()<=33.05);assert.ok(b.getNorthEast().getLat()>=38.65);assert.ok(b.getSouthWest().getLng()<=124.5);assert.ok(b.getNorthEast().getLng()>=132.05);}
assertNation();assert.equal(instance!.draggable,false);
controller.updatePlaces([]);assertNation();
controller.resize();assertNation();
controller.zoom(-1);assert.equal(instance!.draggable,true);
for(const [lat,lng] of [[80,128],[-20,128],[36,30],[36,170],[80,170]]){
 instance!.setCenter(new Point(lat,lng));
 const b=instance!.getBounds();assert.ok(b.getSouthWest().getLat()>=33.05);assert.ok(b.getNorthEast().getLat()<=38.65);assert.ok(b.getSouthWest().getLng()>=124.5);assert.ok(b.getNorthEast().getLng()<=132.05);
}
for(let i=0;i<20;i++)controller.zoom(1);
assert.equal(instance!.getLevel(),12);
instance!.setLevel(14);assert.equal(instance!.getLevel(),12);
controller.zoom(-1);assert.equal(instance!.getLevel(),11);
instance!.setLevel(instance!.max);
instance!.aspect=0.4;controller.resize();assertNation();assert.ok(instance!.max>12);
for(let i=0;i<20;i++)controller.zoom(1);assertNation();
instance!.aspect=2.5;controller.resize();assertNation();
controller.dispose();assert.ok([...listeners.values()].every(s=>s.size===0));
console.log('PASS: unobscured national overview, overview drag lock, portrait/wide resize, four edges, zoom ceiling, listener cleanup');

