'use client';
import {useState} from 'react';
import Link from 'next/link';
import {MessageCircle,PenLine} from 'lucide-react';
import type {Post} from '@/types/domain';
import {PostActions} from './forms';

export function PlaceCommunity({posts,placeId,userId}:{posts:Post[];placeId:string;userId?:string}){
 const [filter,setFilter]=useState<'all'|'review'|'question'>('all');
 const options=[['all','전체'],['review','후기'],['question','질문']] as const;
 const visible=posts.filter(post=>filter==='all'||post.type===filter);
 return <section className="card community" id="community">
  <div className="community-heading"><div><h2><MessageCircle size={22}/>장소별 커뮤니티</h2><p>이 장소의 방문 경험과 궁금한 점을 나눠요.</p></div><Link className="btn" href={`/places/${placeId}/posts/new`}><PenLine size={17}/>글 작성</Link></div>
  <div className="community-filters" role="group" aria-label="게시글 유형">
   {options.map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}<span>{value==='all'?posts.length:posts.filter(post=>post.type===value).length}</span></button>)}
  </div>
  <p className="community-count" role="status">{filter==='all'?'전체':filter==='review'?'후기':'질문'} {visible.length}개 · 최근 공개 글 최대 100개 기준</p>
  {visible.length?visible.map(post=><article className="post" key={post.id}>
   <div className="post-meta"><span className={`tag ${post.type==='question'?'question-tag':''}`}>{post.type==='review'?'후기':'질문'}</span><span>{post.author_name} · {new Date(post.created_at).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'})}</span></div>
   <details><summary>{post.title}</summary><p className="post-body">{post.body}</p></details>
   <PostActions id={post.id} loggedIn={!!userId} owner={userId===post.author_id}/>
  </article>):<div className="empty"><MessageCircle size={30}/><h3>{filter==='all'?'아직 이야기가 없어요':filter==='review'?'아직 방문 후기가 없어요':'아직 질문이 없어요'}</h3><p>{filter==='review'?'다녀온 방문 경험을 들려주세요.':filter==='question'?'이 장소에 대해 궁금한 점을 남겨주세요.':'첫 방문 경험이나 질문을 남겨주세요.'}</p></div>}
 </section>;
}
