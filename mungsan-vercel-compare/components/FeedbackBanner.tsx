 'use client';
import Link from 'next/link';import {usePathname} from 'next/navigation';import {MessageSquare} from 'lucide-react';
export function FeedbackBanner(){const path=usePathname();if(!(path==='/'||path==='/dining'||path.startsWith('/places/')))return null;return <aside className="feedback-banner" aria-label="베타 서비스 의견"><div><MessageSquare size={18} aria-hidden="true"/><p><strong>함께 만드는 멍산책 BETA</strong><span>불편했던 점이나 바라는 기능을 알려주세요.</span></p></div><Link href="/feedback">의견 보내기 <span aria-hidden="true">→</span></Link></aside>;}
