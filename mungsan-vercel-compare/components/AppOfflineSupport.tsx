'use client';

import {useEffect} from 'react';

export function AppOfflineSupport(){
  useEffect(()=>{
    if(process.env.NODE_ENV!=='production'||!('serviceWorker' in navigator))return;
    // Only the generic offline notice is cached, never account or API responses.
    void navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{
      // The online application remains usable when registration is unavailable.
    });
  },[]);
  return null;
}
