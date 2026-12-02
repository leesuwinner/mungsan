import {WalkCommunity} from '@/components/WalkCommunity';
import {requireAdmin,ApiError} from '@/lib/http';
import Link from 'next/link';
import '../../community/community.css';
export const dynamic='force-dynamic';
export default async function CommunityAdmin(){try{await requireAdmin();}catch(e){if(e instanceof ApiError)return <div className="center-state"><h1>운영자 권한이 필요합니다</h1><Link href="/login?next=/admin/community">운영자 로그인</Link></div>;throw e;}return <WalkCommunity view="admin"/>;}
