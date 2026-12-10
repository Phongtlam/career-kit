import Link from "next/link";
import type { WritingListProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";

export function WritingList({ posts, headingLevel }: WritingListProps) {
  const Item = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="writing">
      <SectionHeading level={headingLevel} id="writing">
        Writing
      </SectionHeading>
      {posts.length === 0 ? <p>No posts yet.</p> : null}
      {posts.map((post) => (
        <article key={post.slug}>
          <Item>
            <Link href={`/writing/${post.slug}`}>{post.title}</Link>
          </Item>
          <p>
            <time dateTime={post.date}>{post.date}</time>
          </p>
          <p>{post.description}</p>
        </article>
      ))}
    </section>
  );
}
