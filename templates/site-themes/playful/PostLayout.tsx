import Link from "next/link";
import type { PostLayoutProps } from "@/theme/contract";

export function PostLayout({ post, children }: PostLayoutProps) {
  return (
    <article className="pl-post">
      <p className="pl-back">
        <Link href="/writing">← All writing</Link>
      </p>
      <header className="pl-post-head">
        <h1 className="pl-post-headline">{post.title}</h1>
        <p className="pl-post-meta">
          Published <time dateTime={post.date}>{post.date}</time>
          {post.updated ? (
            <>
              {" · "}Updated <time dateTime={post.updated}>{post.updated}</time>
            </>
          ) : null}
        </p>
        {post.tags.length ? <p className="pl-post-meta">{post.tags.join(" · ")}</p> : null}
      </header>
      <div className="pl-prose">{children}</div>
      <footer className="pl-post-foot">
        <a href={`/writing/${post.slug}.md`}>Read as markdown</a>
      </footer>
    </article>
  );
}
