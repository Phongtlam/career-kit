// A deliberately bare App Router page: no description, canonical, Open Graph, JSON-LD, robots, sitemap, llms.txt or /resume.json.
export default function Home() {
  return (
    <main>
      <h1>Jane Doe</h1>
      <p>Hello from a site with no SEO work done.</p>
      <img src="/portrait.png" width="40" height="40" />
    </main>
  );
}
