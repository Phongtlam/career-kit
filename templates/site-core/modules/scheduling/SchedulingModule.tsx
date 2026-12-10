import type { SiteConfig } from "../../lib/site-config-types";
import { schedulingUrl } from "../options";
import { BookButton } from "./BookButton";
import "./scheduling.css";

/** Calendly or Cal.com embed behind a click. Renders nothing unless the configured URL is https on calendly.com or cal.com. */
export function SchedulingModule({ config }: { config: Pick<SiteConfig, "moduleOptions"> }) {
  const url = schedulingUrl(config);
  if (!url) return null;
  return (
    <div className="ck-module ck-scheduling">
      <BookButton url={url.href} />
    </div>
  );
}
