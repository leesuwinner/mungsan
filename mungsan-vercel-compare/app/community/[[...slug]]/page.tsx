import {notFound} from 'next/navigation';
import {WalkCommunity} from '@/components/WalkCommunity';
import {currentUser} from '@/lib/supabase';
import '../community.css';
export const metadata={title:'함께걷기'};
export default async function CommunityPage({params}:{params:Promise<{slug?:string[]}>}){const {slug=[]}=await params;if(slug.length>2||(slug.length===2&&slug[1]!=='edit'))notFound();const user=await currentUser();const route=slug[0];const identity=`${user?.id??'guest'}:${slug.join('/')||'list'}`;if(!route)return <WalkCommunity key={identity}/>;if(slug.length===1&&['new','my','notifications'].includes(route))return <WalkCommunity key={identity} view={route}/>;if(!/^[0-9a-f-]{36}$/.test(route))notFound();return <WalkCommunity key={identity} view={slug[1]==='edit'?'edit':'detail'} id={route}/>;}
