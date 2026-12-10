import Link from "next/link";
import { Nav } from "@/components/theme-kit/Nav";
import { ThemeToggle } from "@/components/theme-kit/ThemeToggle";
import { THEME_SCRIPT } from "@/lib/theme-init";
import type { LayoutProps } from "@/theme/contract";
import "./theme.css";

export function Layout({ children, nav, siteName }: LayoutProps) {
  return (
    <div className="pl-shell">
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <a className="pl-skip" href="#main">
        Skip to main content
      </a>
      <header className="pl-header">
        <Link href="/" className="pl-wordmark">
          {siteName}
        </Link>
        <Nav items={nav} className="pl-nav" />
        <ThemeToggle className="pl-toggle" />
      </header>
      <main id="main" className="pl-main">
        {children}
      </main>
      <footer className="pl-footer">
        <p>{siteName}</p>
        <p>
          <a href="/llms.txt">llms.txt</a> · <a href="/resume.json">resume.json</a> · <a href="/rss.xml">RSS</a>
        </p>
      </footer>
    </div>
  );
}
