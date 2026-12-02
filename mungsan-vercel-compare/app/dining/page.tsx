import {initialPlaces} from '@/lib/initial-places';
import {MapExplorer} from '@/components/MapExplorer';
export const dynamic='force-dynamic';
export const metadata={title:'음식점·카페 찾기'};
export default async function Dining(){const {items,mode,total}=await initialPlaces('dining');return <div className="home"><MapExplorer key="dining" places={items} mode={mode} total={total} scope="dining"/></div>;}
