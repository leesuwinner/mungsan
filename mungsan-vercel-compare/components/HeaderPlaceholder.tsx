import Link from 'next/link';
export function HeaderPlaceholder(){return <header className="header"><Link href="/" className="brand">🐾 멍산책 <span className="beta">BETA</span></Link><span className="help" role="status">계정 확인 중…</span></header>;}
