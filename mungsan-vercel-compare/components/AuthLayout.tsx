import {Scene} from './Scene';
export function AuthLayout({children}:{children:React.ReactNode}){return <section className="login-page"><div className="login-art"><Scene/><div><span className="eyebrow">WALK TOGETHER</span><h2>같이 걸으면<br/>더 좋은 길.</h2><p>오늘의 발견이 내일의 산책이 되도록.</p></div></div>{children}</section>;}
