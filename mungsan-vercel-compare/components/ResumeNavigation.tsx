'use client';
import {useEffect} from 'react';
import {resumeDestination} from '@/lib/resume-navigation';

export function ResumeNavigation(){
  useEffect(()=>{
    let resumed=false;
    let wasHidden=document.visibilityState==='hidden';
    const visibility=()=>{
      if(document.visibilityState==='hidden')wasHidden=true;
      else if(wasHidden){resumed=true;wasHidden=false;}
    };
    const restored=(event:PageTransitionEvent)=>{if(event.persisted)resumed=true;};
    const navigate=(event:MouseEvent)=>{
      if(!resumed||event.defaultPrevented||!(event.target instanceof Element))return;
      const link=event.target.closest('a[href]');
      if(!link)return;
      const destination=resumeDestination({href:link.getAttribute('href')!,currentUrl:window.location.href,button:event.button,modified:event.ctrlKey||event.metaKey||event.shiftKey||event.altKey,target:link.getAttribute('target'),download:link.hasAttribute('download')});
      if(!destination)return;
      // Only an explicit navigation reloads the document. Never reload on focus:
      // the user may be midway through a report or reviewing a selected place.
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(destination);
    };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pageshow',restored);
    document.addEventListener('click',navigate,true);
    return()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pageshow',restored);
      document.removeEventListener('click',navigate,true);
    };
  },[]);
  return null;
}
