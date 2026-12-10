import Link from "next/link";

export function NotFound() {
  return (
    <section aria-labelledby="not-found" className="pro-hero">
      <h1 id="not-found" className="pro-name">
        Page not found
      </h1>
      <p className="pro-summary">
        That page does not exist. <Link href="/">Go to the home page</Link>.
      </p>
    </section>
  );
}
