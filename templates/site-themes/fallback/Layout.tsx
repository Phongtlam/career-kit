import Link from "next/link";
import type { LayoutProps } from "@/theme/contract";
import "./fallback.css";

export function Layout({ children, nav, siteName }: LayoutProps) {
  return (
    <div className="fb-shell">
      <a className="fb-skip" href="#main">
        Skip to main content
      </a>
      <header>
        <p>
          <Link href="/">{siteName}</Link>
        </p>
        <nav className="fb-nav" aria-label="Primary">
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer>
        <p>{siteName}</p>
        <p>
          Machine-readable: <a href="/llms.txt">llms.txt</a>, <a href="/resume.json">resume.json</a>, <a href="/rss.xml">RSS</a>
        </p>
      </footer>
    </div>
  );
}
