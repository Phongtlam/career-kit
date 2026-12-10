import Link from "next/link";
import type { PostLayoutProps } from "@/theme/contract";

export function PostLayout({ post, children }: PostLayoutProps) {
  return (
    <article className="pro-post">
      <p className="pro-back">
        <Link href="/writing">← All writing</Link>
      </p>
      <header className="pro-post-head">
        <h1 className="pro-post-title">{post.title}</h1>
        <p className="pro-post-meta">
          Published <time dateTime={post.date}>{post.date}</time>
          {post.updated ? (
            <>
              {" · "}Updated <time dateTime={post.updated}>{post.updated}</time>
            </>
          ) : null}
        </p>
        {post.tags.length ? <p className="pro-post-meta">{post.tags.join(" · ")}</p> : null}
      </header>
      <div className="pro-prose">{children}</div>
      <footer className="pro-post-foot">
        <a href={`/writing/${post.slug}.md`}>Read as markdown</a>
      </footer>
    </article>
  );
}
