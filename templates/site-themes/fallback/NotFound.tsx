import Link from "next/link";

export function NotFound() {
  return (
    <section aria-labelledby="not-found">
      <h1 id="not-found">Page not found</h1>
      <p>
        That page does not exist. <Link href="/">Go to the home page</Link>.
      </p>
    </section>
  );
}
