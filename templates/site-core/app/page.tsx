import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { ModuleSection } from "@/components/theme-kit/ModuleSection";
import { hasResumePdf } from "@/components/theme-kit/files";
import { graph, profilePageNode } from "@/lib/jsonld";
import { homeMetadata } from "@/lib/metadata";
import { LATEST_POSTS_ON_HOME, getAllPosts, getProfile, siteConfig } from "@/lib/site";
import { MapModule } from "@/modules/map/MapModule";
import { SchedulingModule } from "@/modules/scheduling/SchedulingModule";
import { Timeline } from "@/modules/timeline/Timeline";
import { showMap, showScheduling, showTimeline } from "@/modules/options";
import { theme } from "@theme";

export const metadata: Metadata = homeMetadata(siteConfig);

export default function HomePage() {
  const { Hero, Experience, Projects, WritingList, Contact } = theme;
  const profile = getProfile();
  const projects = profile.projects ?? [];
  return (
    <>
      <JsonLd data={graph(profilePageNode(siteConfig))} />
      <Hero profile={profile} config={siteConfig} hasResumePdf={hasResumePdf()} />
      {showTimeline(siteConfig, profile) ? (
        <ModuleSection id="timeline" title="Career timeline">
          <Timeline work={profile.work ?? []} />
        </ModuleSection>
      ) : null}
      <Experience work={profile.work ?? []} />
      {projects.length ? <Projects projects={projects} /> : null}
      <WritingList posts={getAllPosts().slice(0, LATEST_POSTS_ON_HOME)} />
      {showMap(siteConfig) ? (
        <ModuleSection id="places" title="Places">
          <MapModule config={siteConfig} />
        </ModuleSection>
      ) : null}
      <Contact profile={profile} config={siteConfig} />
      {showScheduling(siteConfig) ? (
        <ModuleSection id="scheduling" title="Book a time">
          <SchedulingModule config={siteConfig} />
        </ModuleSection>
      ) : null}
    </>
  );
}
