import type { PostLayoutProps } from "@/theme/contract";

export function PostLayout({ post, children }: PostLayoutProps) {
  return (
    <article>
      <header>
        <h1>{post.title}</h1>
        <p>
          <time dateTime={post.date}>{post.date}</time>
          {post.updated ? (
            <>
              {" "}
              (updated <time dateTime={post.updated}>{post.updated}</time>)
            </>
          ) : null}
        </p>
        {post.tags.length ? <p>Tags: {post.tags.join(", ")}</p> : null}
      </header>
      {children}
      <footer>
        <p>
          <a href={`/writing/${post.slug}.md`}>Read as markdown</a>
        </p>
      </footer>
    </article>
  );
}
