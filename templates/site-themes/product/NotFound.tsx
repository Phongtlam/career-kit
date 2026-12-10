import Link from "next/link";

export function NotFound() {
  return (
    <section aria-labelledby="not-found" className="pd-hero">
      <h1 id="not-found" className="pd-name">
        Page not found
      </h1>
      <p className="pd-summary">
        That page does not exist. <Link href="/">Go to the home page</Link>.
      </p>
    </section>
  );
}
