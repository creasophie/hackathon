"use client";

import { useEffect, useRef } from "react";
import { startHero } from "@/lib/sketch/hero";

/**
 * The home hero: WORLD / PEACE / GOES / PUBLIC are held and walked past while you scroll, with pen
 * sketches drawn onto each word, ending in the lockup and the launch-event details.
 * All words, dates and copy here are plain markup, so editing them never touches the animation code.
 */
export function Hero({ lead, eventLine, place, description }: { lead: string; eventLine: [string, string]; place: string; description: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => (ref.current ? startHero(ref.current) : undefined), []);

  return (
    <section ref={ref} className="wph" aria-label="World Peace Goes Public">
      <h1 className="sr-only">World Peace Goes Public</h1>
      <div className="wph-stage">
        <div className="wph-scenes" aria-hidden="true" />
        <div className="wph-info">
          <p className="lead">{lead}</p>
          <div className="grp">
            <p className="A" style={{ fontSize: "clamp(17px,2.4vw,84px)", lineHeight: 1, margin: "0 0 .5em", color: "var(--signal)" }}>Launch event</p>
            <p className="A" style={{ fontSize: "clamp(24px,4.3vw,150px)", lineHeight: 0.98, margin: ".1em 0 .35em" }}>
              {eventLine[0]}
              <br />
              {eventLine[1]}
            </p>
            <p className="mono-label">{place}</p>
          </div>
          <p className="desc">{description}</p>
        </div>
        <div className="wph-hud mono-label" aria-hidden="true">
          <span className="wph-n">(00)</span>
          <span className="wph-cap" />
          <span>Amsterdam / 2027</span>
        </div>
        <button type="button" className="wph-skip mono-label">Skip &rarr;</button>
        <div className="wph-hint mono-label" aria-hidden="true">
          Scroll
          <br />
          &darr;
        </div>
      </div>
    </section>
  );
}
