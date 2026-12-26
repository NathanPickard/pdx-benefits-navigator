import { Sparkles } from "lucide-react";

import { JurisdictionPill } from "@/components/brand/JurisdictionPill";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { LOCAL_LAYER_MAX, LOCAL_LAYER_MIN } from "@/components/landing/content";
import { formatUsd } from "@/lib/estimate";
import { HIDDEN_GEM_HIGHLIGHTS } from "@/lib/hiddenGemHighlights";
import { HIDDEN_GEM_COUNT } from "@/lib/programs";

export function HiddenGems() {
  return (
    <section className="rc-container rc-section-pad">
      <SectionHeading
        kicker="The hidden gems"
        title="Programs Portland built — but most tools miss."
      >
        <p
          style={{
            maxWidth: 380,
            color: "var(--ink-3)",
            margin: 0,
            fontSize: "0.94rem",
          }}
        >
          Portland&rsquo;s {HIDDEN_GEM_COUNT} hidden-gem programs alone add{" "}
          <strong style={{ color: "var(--moss-2)" }}>
            {formatUsd(LOCAL_LAYER_MIN)}–{formatUsd(LOCAL_LAYER_MAX)} a year
          </strong>{" "}
          for our three example households.
        </p>
      </SectionHeading>

      <div className="rc-cols-3">
        {HIDDEN_GEM_HIGHLIGHTS.map((g) => (
          <article key={g.programId} className="rc-card" style={{ padding: 24 }}>
            <div
              className="flex items-center justify-between mb-3 flex-wrap"
              style={{ gap: 6 }}
            >
              <JurisdictionPill jurisdiction={g.jurisdiction} />
              <span
                className="pill pill-sun"
                style={{ fontSize: "0.72rem" }}
              >
                <Sparkles size={11} /> Hidden gem
              </span>
            </div>
            <h3
              className="font-display"
              style={{
                fontSize: "1.3rem",
                lineHeight: 1.2,
                margin: "0 0 8px",
                fontWeight: 500,
                letterSpacing: "-0.015em",
              }}
            >
              {g.name}
            </h3>
            <p
              style={{
                color: "var(--ink-2)",
                fontSize: "0.92rem",
                lineHeight: 1.55,
                margin: 0,
              }}
            >
              {g.blurb}
            </p>
            <div className="divider my-4" />
            <div className="flex items-end justify-between">
              <span
                className="tabular"
                style={{
                  fontSize: "1.1rem",
                  color: "var(--moss-2)",
                  fontWeight: 600,
                }}
              >
                {g.value}
              </span>
              <span className="tag">per year</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
