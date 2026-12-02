import {Suspense} from 'react';
import {AppOfflineSupport} from '@/components/AppOfflineSupport';
import {HeaderPlaceholder} from '@/components/HeaderPlaceholder';
import {FormGuard} from '@/components/FormGuard';
import {FeedbackBanner} from '@/components/FeedbackBanner';
import {ResumeNavigation} from '@/components/ResumeNavigation';
import type {Metadata,Viewport} from 'next';import {Header} from '@/components/Header';import './globals.css';
import './typography.css';
export const viewport:Viewport={themeColor:'#196b50'};
export const metadata:Metadata={title:{default:'멍산책 — 함께 걷는 우리 동네',template:'%s | 멍산책'},description:'전국의 반려견 산책 장소를 찾고, 환경 정보와 보호자들의 경험을 확인하세요.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ko"><body><AppOfflineSupport/><ResumeNavigation/><FormGuard/><a className="skip" href="#main">본문으로 바로가기</a><Suspense fallback={<HeaderPlaceholder/>}><Header/></Suspense><FeedbackBanner/><main id="main">{children}</main><footer><strong>멍산책</strong><span>함께 걷는 길을 생각합니다.</span><span>전국 공원·산책로 시범 서비스 · MVP 0.2</span></footer></body></html>;}
