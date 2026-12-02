import {z} from 'zod';
import regions from './regions.json';
export const PAGE_SIZE=50;
export const placeQuerySchema=z.object({
 page:z.coerce.number().int().min(1).max(10000).default(1),
 scope:z.enum(['walk','dining']).default('walk'),
 category:z.enum(['all','park','trail','restaurant','cafe']).default('all'),
 region:z.string().refine(v=>v===''||regions.includes(v)).default(''),
});
export type PlaceQuery=z.infer<typeof placeQuerySchema>;
export function searchTerm(q:string){return q.slice(0,100).replace(/[^\p{L}\p{N}\s-]/gu,'').trim();}
