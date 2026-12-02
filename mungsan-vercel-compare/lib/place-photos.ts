import photos from './place-photos.json';
import type {Place,PlacePhoto} from '../types/domain';
// Reviewed initial API photos, keyed by the stable source ID, not editable place names.
export function withPlacePhoto(place:Place):Place{
 if(place.photo_hidden)return {...place,photo:null};
 if(place.representative_photo_id)return {...place,photo:{url:`/api/place-photos/${place.representative_photo_id}`,license:'Contribution',credit:place.photo_credit||'익명 제보',checkedAt:place.updated_at}};
 const photo=place.source_type==='public_api'&&place.source_external_id
  ? (photos as Record<string,PlacePhoto>)[place.source_external_id] : null;
 return {...place,photo:photo??null};
}
