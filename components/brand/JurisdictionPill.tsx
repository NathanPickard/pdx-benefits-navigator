import type { Chrome } from "@/lib/i18n";
import { jurisdictionLabel } from "@/lib/programLabels";
import type { Program } from "@/types/program";

const CLASS: Record<Program["jurisdiction"], string> = {
  federal: "pill-clay",
  oregon: "pill-sky",
  multnomah: "pill-moss",
  portland: "pill-rose",
};

export function JurisdictionPill({
  jurisdiction,
  chrome,
}: {
  jurisdiction: Program["jurisdiction"];
  /** The bundle to take the label from; English when left out. */
  chrome?: Chrome;
}) {
  return (
    <span className={`pill ${CLASS[jurisdiction]}`}>{jurisdictionLabel(jurisdiction, chrome)}</span>
  );
}
