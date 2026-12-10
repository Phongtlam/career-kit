import type { ExternalPost } from "./external";
import "./feed.css";

export interface ExternalPostsProps {
  posts: ExternalPost[];
  /** Heading element for the group title: the h2/h3 below the page's own heading. */
  titleAs?: "h2" | "h3";
  /** Group title; default "Also published elsewhere". */
  title?: string;
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/**
 * Posts published on other sites, merged into the writing page. Each row is marked external (a visible badge, data-external,
 * the host name) and links out; there is no local page or markdown twin for them.
 */
export function ExternalPosts({ posts, titleAs: Title = "h2", title = "Also published elsewhere" }: ExternalPostsProps) {
  if (posts.length === 0) return null;
  return (
    <div className="ck-module ck-external" data-testid="external-posts">
      <Title className="ck-external-title">{title}</Title>
      <ul className="ck-external-list">
        {posts.map((post) => (
          <li key={post.url} className="ck-external-item" data-external="true">
            <p className="ck-external-meta">
              <time dateTime={post.date}>{post.date}</time>
              <span className="ck-external-badge">External</span>
              <span className="ck-external-host">{hostOf(post.url)}</span>
            </p>
            <a className="ck-external-link" href={post.url} rel="noopener noreferrer">
              {post.title}
              <span className="ck-visually-hidden"> (external site)</span>
            </a>
            {post.description ? <p className="ck-external-desc">{post.description}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
