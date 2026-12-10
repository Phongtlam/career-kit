import Link from "next/link";
import { Nav } from "@/components/theme-kit/Nav";
import { ThemeToggle } from "@/components/theme-kit/ThemeToggle";
import { THEME_SCRIPT } from "@/lib/theme-init";
import type { LayoutProps } from "@/theme/contract";
import "./theme.css";

export function Layout({ children, nav, siteName }: LayoutProps) {
  return (
    <div className="pd-shell">
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <a className="pd-skip" href="#main">
        Skip to main content
      </a>
      <header className="pd-header">
        <Link href="/" className="pd-wordmark">
          {siteName}
        </Link>
        <Nav items={nav} className="pd-nav" />
        <ThemeToggle className="pd-toggle" />
      </header>
      <main id="main" className="pd-main">
        {children}
      </main>
      <footer className="pd-footer">
        <p>{siteName}</p>
        <p>
          <a href="/llms.txt">llms.txt</a> · <a href="/resume.json">resume.json</a> · <a href="/rss.xml">RSS</a>
        </p>
      </footer>
    </div>
  );
}
