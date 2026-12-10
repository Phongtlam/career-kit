import type { Theme } from "@/theme/contract";
import { Contact } from "./Contact";
import { Experience } from "./Experience";
import { SectionHeading } from "./Heading";
import { Hero } from "./Hero";
import { Layout } from "./Layout";
import { NotFound } from "./NotFound";
import { PostLayout } from "./PostLayout";
import { Projects } from "./Projects";
import { ResumeView } from "./ResumeView";
import { WritingList } from "./WritingList";

const sectionClassName = "pro-section";

export const theme: Theme = { Layout, Hero, Experience, Projects, WritingList, PostLayout, ResumeView, Contact, NotFound, SectionHeading, sectionClassName };
export default theme;
