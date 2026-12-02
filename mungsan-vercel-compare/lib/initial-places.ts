import 'server-only';
import {unstable_cache} from 'next/cache';
import {listPlaces} from './data';
// Only the two public first pages are cached. Never cache session-dependent data.
export const initialPlacesTag='public-initial-places';
export const initialPlaces=unstable_cache(
 async(scope:'walk'|'dining')=>listPlaces('',null,{scope,page:1,region:'',category:'all'}),
 ['public-initial-places-v1',process.env.NEXT_PUBLIC_SUPABASE_URL??'unconfigured'],
 {revalidate:60,tags:[initialPlacesTag]}
);
