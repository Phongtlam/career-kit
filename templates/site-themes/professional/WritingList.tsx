import Link from "next/link";
import type { WritingListProps } from "@/theme/contract";
import { ExternalPosts } from "@/modules/feed-import/ExternalPosts";
import { SectionHeading } from "./Heading";

export function WritingList({ posts, externalPosts = [], headingLevel }: WritingListProps) {
  const Title = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="writing" className="pro-section">
      <SectionHeading level={headingLevel} id="writing">
        Writing
      </SectionHeading>
      {posts.length === 0 ? <p className="pro-empty">No posts yet.</p> : null}
      <ol className="pro-posts">
        {posts.map((post) => (
          <li key={post.slug} className="pro-entry">
            <div className="pro-entry-meta">
              <p className="pro-dates">
                <time dateTime={post.date}>{post.date}</time>
              </p>
            </div>
            <div className="pro-entry-body">
              <Title className="pro-entry-title">
                <Link href={`/writing/${post.slug}`}>{post.title}</Link>
              </Title>
              <p>{post.description}</p>
            </div>
          </li>
        ))}
      </ol>
      <ExternalPosts posts={externalPosts} titleAs={headingLevel === 1 ? "h2" : "h3"} />
    </section>
  );
}
