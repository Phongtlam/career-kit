import Link from "next/link";

export function NotFound() {
  return (
    <section aria-labelledby="not-found" className="pl-hero">
      <h1 id="not-found" className="pl-greeting">
        Oops, <span className="pl-greeting-name">404</span>.
      </h1>
      <p className="pl-summary">
        Page not found. <Link href="/">Go to the home page</Link>.
      </p>
    </section>
  );
}
