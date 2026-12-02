'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Map,Coffee,Plus,ShieldCheck,Users} from 'lucide-react';

export function NavigationLinks({onNavigate,isAdmin=false}:{onNavigate?:()=>void;isAdmin?:boolean}){
 const pathname=usePathname();
 return <>{[{href:'/',label:'산책길 찾기',Icon:Map},{href:'/dining',label:'음식점·카페 찾기',Icon:Coffee},{href:'/reports',label:'장소 제보',Icon:Plus},{href:'/community',label:'함께걷기',Icon:Users},...(isAdmin?[{href:'/admin',label:'관리자',Icon:ShieldCheck}]:[])].map(({href,label,Icon})=><Link key={href} href={href} onClick={onNavigate} className="navigation-link" aria-current={(pathname===href||(href==='/community'&&pathname.startsWith('/community/')))?'page':undefined}><Icon size={17}/>{label}</Link>)}</>;
}

