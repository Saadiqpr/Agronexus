"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Comment = { id:string; body:string; author:{ profile?:{fullName:string} } };
type Post = { id:string; title:string; body:string; category:string; createdAt:string; author:{id:string; profile?:{fullName:string}; role:string}; comments:Comment[]; likes:{id:string}[] };

export default function CommunityPage() {
  const [posts,setPosts]=useState<Post[]>([]);
  const [error,setError]=useState("");
  async function load(){try{setPosts(await api<Post[]>("/api/v1/community/posts"))}catch(caught){setError(caught instanceof Error?caught.message:"Unable to load community")}}
  useEffect(()=>{const timer=window.setTimeout(()=>{void load()},0);return()=>window.clearTimeout(timer)},[]);

  async function createPost(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try{await api("/api/v1/community/posts",{method:"POST",body:JSON.stringify({title:form.get("title"),body:form.get("body"),category:form.get("category")})});event.currentTarget.reset();await load()}catch(caught){setError(caught instanceof Error?caught.message:"Unable to create post")}
  }
  async function addComment(postId:string,event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try{await api(`/api/v1/community/posts/${postId}/comments`,{method:"POST",body:JSON.stringify({body:form.get("body")})});event.currentTarget.reset();await load()}catch(caught){setError(caught instanceof Error?caught.message:"Unable to add comment")}
  }

  return (
    <main className="min-h-screen bg-[#F6F8F4] px-5 py-10">
      <section className="mx-auto max-w-5xl">
        <p className="text-sm font-bold uppercase tracking-widest text-[#237A4B]">Farmer community</p>
        <h1 className="mt-2 text-4xl font-semibold">Agricultural discussions</h1>
        {error&&<p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
        <form onSubmit={createPost} className="mt-6 grid gap-3 rounded-2xl bg-white p-5">
          <input name="title" required placeholder="Discussion title" className="h-12 rounded-lg border px-3"/>
          <textarea name="body" required placeholder="Share a question or farming update" rows={3} className="rounded-lg border p-3"/>
          <div className="flex gap-3"><select name="category" className="h-12 flex-1 rounded-lg border px-3">{["General Discussion","Crop Advice","Disease and Pests","Irrigation","Market Discussion","Farming Techniques"].map(category=><option key={category}>{category}</option>)}</select><button className="rounded-lg bg-[#123D2B] px-5 font-bold text-white">Post</button></div>
        </form>
        <div className="mt-8 space-y-4">
          {posts.map(post=><article key={post.id} className="rounded-2xl border bg-white p-6">
            <div className="flex justify-between gap-3"><div><span className="text-xs font-bold text-[#237A4B]">{post.category}</span><h2 className="mt-2 text-xl font-semibold">{post.title}</h2></div><span className="text-xs text-stone-400">{new Date(post.createdAt).toLocaleDateString("en-PK")}</span></div>
            <p className="mt-3 leading-7 text-stone-600">{post.body}</p>
            <p className="mt-4 text-sm text-stone-500">{post.author.profile?.fullName||"AgroNexus member"} · {post.author.role} · {post.comments.length} comments · {post.likes.length} likes</p>
            <div className="mt-4 flex gap-4"><button onClick={()=>void api(`/api/v1/community/posts/${post.id}/like`,{method:"POST"}).then(load)} className="text-sm font-bold text-[#237A4B]">Like</button><button onClick={()=>void api(`/api/v1/community/posts/${post.id}/like`,{method:"DELETE"}).then(load)} className="text-sm text-stone-500">Unlike</button></div>
            <div className="mt-5 space-y-2">{post.comments.map(comment=><div key={comment.id} className="rounded-lg bg-stone-50 p-3"><p className="text-xs font-semibold">{comment.author.profile?.fullName||"Member"}</p><p className="mt-1 text-sm">{comment.body}</p></div>)}</div>
            <form onSubmit={(event)=>void addComment(post.id,event)} className="mt-4 flex gap-2"><input name="body" required placeholder="Write a comment" className="h-10 flex-1 rounded-lg border px-3"/><button className="rounded-lg bg-[#123D2B] px-4 text-sm font-bold text-white">Comment</button></form>
          </article>)}
          {!posts.length&&<p className="rounded-2xl border border-dashed p-10 text-center text-stone-500">No community discussions yet.</p>}
        </div>
      </section>
    </main>
  );
}
