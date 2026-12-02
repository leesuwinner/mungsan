import 'server-only';
import {adminClient} from './supabase';
export const PHOTO_BUCKET='place-report-photos';

// DB deletion immediately revokes delivery. Storage deletion is retried on the
// next report/admin request if the provider is temporarily unavailable.
export async function cleanupPhotoFiles(){
 const db=adminClient();
 const stale=await db.from('place_reports').delete().eq('photos_ready',false).lt('created_at',new Date(Date.now()-86400000).toISOString());
 if(stale.error)throw Error('PHOTO_STAGING_CLEANUP');
 const {data,error}=await db.from('photo_file_cleanup').select('object_key').order('created_at').limit(30);
 if(error)throw Error('PHOTO_QUEUE_READ');
 if(!data?.length)return;
 const keys=data.map(p=>p.object_key);
 const removed=await db.storage.from(PHOTO_BUCKET).remove(keys);
 if(removed.error)throw Error('PHOTO_STORAGE_CLEANUP');
 const ack=await db.from('photo_file_cleanup').delete().in('object_key',keys);
 if(ack.error)throw Error('PHOTO_QUEUE_ACK');
}
export async function tryPhotoCleanup(){try{await cleanupPhotoFiles();}catch{console.error('PHOTO_CLEANUP_RETRY_REQUIRED');}}
