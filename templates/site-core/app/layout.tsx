import type { Metadata } from "next";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/JsonLd";
import { graph, personNode, websiteNode } from "@/lib/jsonld";
import { rootMetadata } from "@/lib/metadata";
import { NAV, getProfile, siteConfig } from "@/lib/site";
import { theme } from "@theme";

export const metadata: Metadata = rootMetadata(siteConfig);

export default function RootLayout({ children }: { children: ReactNode }) {
  const { Layout } = theme;
  return (
    <html lang={siteConfig.locale} suppressHydrationWarning>
      <head>
        <JsonLd data={graph(personNode(getProfile(), siteConfig), websiteNode(siteConfig))} />
        {siteConfig.socials.map((s) => (
          <link key={s.url} rel="me" href={s.url} />
        ))}
      </head>
      <body>
        <Layout nav={NAV} siteName={siteConfig.name}>
          {children}
        </Layout>
      </body>
    </html>
  );
}
