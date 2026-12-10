import Link from "next/link";
import type { PostLayoutProps } from "@/theme/contract";

export function PostLayout({ post, children }: PostLayoutProps) {
  return (
    <article className="pd-post">
      <p className="pd-back">
        <Link href="/writing">← All writing</Link>
      </p>
      <header className="pd-post-head">
        <h1 className="pd-post-title">{post.title}</h1>
        <p className="pd-post-meta">
          Published <time dateTime={post.date}>{post.date}</time>
          {post.updated ? (
            <>
              {" · "}Updated <time dateTime={post.updated}>{post.updated}</time>
            </>
          ) : null}
        </p>
        {post.tags.length ? <p className="pd-post-meta">{post.tags.join(" · ")}</p> : null}
      </header>
      <div className="pd-prose">{children}</div>
      <footer className="pd-post-foot">
        <a href={`/writing/${post.slug}.md`}>Read as markdown</a>
      </footer>
    </article>
  );
}
