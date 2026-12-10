import Link from "next/link";
import type { WritingListProps } from "@/theme/contract";
import { ExternalPosts } from "@/modules/feed-import/ExternalPosts";
import { SectionHeading } from "./Heading";

export function WritingList({ posts, externalPosts = [], headingLevel }: WritingListProps) {
  const Title = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="writing" className="pl-section">
      <SectionHeading level={headingLevel} id="writing">
        Writing
      </SectionHeading>
      {posts.length === 0 ? <p className="pl-empty">No posts yet.</p> : null}
      <ol className="pl-posts">
        {posts.map((post) => (
          <li key={post.slug} className="pl-post-row">
            <p className="pl-stamp">
              <time dateTime={post.date}>{post.date}</time>
            </p>
            <div>
              <Title className="pl-post-title">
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
