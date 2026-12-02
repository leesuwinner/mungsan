'use client';
import {useRef,useState} from 'react';
import {Menu,X} from 'lucide-react';
import {NavigationLinks} from './NavigationLinks';import {AccountButton} from './AccountControls';

export function MobileMenu({isAdmin=false}:{isAdmin?:boolean}){
 const [open,setOpen]=useState(false);
 const toggle=useRef<HTMLButtonElement>(null);
 return <div className="mobile-menu" onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);toggle.current?.focus();}}}>
  <button ref={toggle} className="mobile-menu-toggle" aria-label={open?'메뉴 닫기':'메뉴 열기'} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
  {open&&<nav id="mobile-navigation" aria-label="모바일 메뉴"><NavigationLinks isAdmin={isAdmin} onNavigate={()=>setOpen(false)}/><AccountButton/></nav>}
 </div>;
}

