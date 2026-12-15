import { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { designs, type Design } from "@/lib/design";
import { useLanguage } from "./language";
import { useDropdown } from "./use-dropdown";

export function DesignSwitch({ design, onSelect }: { design: Design; onSelect: (design: Design) => void }) {
  const { t } = useLanguage();
  const names = { original: t.originalDesign, atelier: t.atelierDesign, nocturne: t.nocturneDesign, pop: t.popDesign };
  const { open, toggle, dismiss, trigger, container } = useDropdown();
  const id = useId();

  return (
    <div className="design-switch" ref={container}>
      <button className="design-trigger" type="button" ref={trigger}
        aria-label={t.designLabel + ", " + names[design]} title={t.designLabel}
        aria-expanded={open} aria-controls={id} onClick={toggle}>
        <span className="design-chip" data-swatch={design} aria-hidden="true" />
        <span>{names[design]}</span><ChevronDown size={15} />
      </button>
      <div id={id} role="group" aria-label={t.designLabel} className="design-options" hidden={!open}>
        <p>{t.designLabel}</p>
        {designs.map(option => (
          <button type="button" data-option={option} key={option} aria-pressed={option === design}
            onClick={() => { onSelect(option); dismiss(); }}>
            <span className="design-sample" aria-hidden="true" data-swatch={option}>Aa</span>
            <span><strong>{names[option]}</strong><small>{t[`${option}Hint`]}</small></span>
            {option === design && <Check size={18} />}
          </button>
        ))}
      </div>
    </div>
  );
}
