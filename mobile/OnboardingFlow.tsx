import { useState } from "react";
import { FitControls, standard } from "./Fit";

export type OnboardingDna = {
  ageGroup: string;
  country: string;
  language: string;
  presentation: string;
  lifestyle: string;
  preferredStyles: string[];
  preferredColors: string[];
  occasions: string[];
  skinToneHex: string;
  undertone: string;
  heightCm: string;
  proportionsNote: string;
  groomingFocus: string;
  comfortNote: string;
  coverageNote: string;
};

export const EMPTY_ONBOARDING_DNA: OnboardingDna = {
  ageGroup: "18–24",
  country: "India",
  language: "English",
  presentation: "Menswear / Everyday",
  lifestyle: "Student / Campus",
  preferredStyles: ["Minimalist"],
  preferredColors: ["White", "Charcoal", "Navy"],
  occasions: ["Everyday", "Date night"],
  skinToneHex: "",
  undertone: "",
  heightCm: "",
  proportionsNote: "",
  groomingFocus: "Low-maintenance hair & SPF",
  comfortNote: "Breathable fabrics",
  coverageNote: "",
};

const SKIN_TONES = [
  "#F6EDE4",
  "#F3E7DB",
  "#F7EAD0",
  "#EADABA",
  "#D7BD96",
  "#C69C6D",
  "#A57449",
  "#7D5132",
  "#52321E",
  "#332016",
];

const PALETTE_SWATCHES = [
  { name: "White", hex: "#FFFFFF" },
  { name: "Sand", hex: "#E7DFD3" },
  { name: "Navy", hex: "#1E3A8A" },
  { name: "Olive", hex: "#556B45" },
  { name: "Charcoal", hex: "#33363B" },
  { name: "Burgundy", hex: "#6B2438" },
];

export function OnboardingFlow({
  dna,
  fit,
  style,
  climate,
  budget,
  onChangeDna,
  onUpdatePrefs,
  onFinish,
}: {
  dna: OnboardingDna;
  fit: typeof standard;
  style: string;
  climate: string;
  budget: number;
  onChangeDna: (patch: Partial<OnboardingDna>) => void;
  onUpdatePrefs: (patch: { fit?: typeof standard; style?: string; climate?: string; budget?: number }) => void;
  onFinish: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const toggleMulti = (field: "preferredStyles" | "preferredColors" | "occasions", val: string) => {
    const cur = dna[field];
    const next = cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val];
    onChangeDna({ [field]: next });
  };

  return (
    <div className="formStack">
      <section>
        <small>Personal Style DNA · Step {step} of 4 (All fields optional)</small>
        <h2>
          {step === 1 && "Basic preferences"}
          {step === 2 && "Fashion preferences"}
          {step === 3 && "Optional appearance calibration"}
          {step === 4 && "Grooming, comfort & accessibility"}
        </h2>
        <p>
          {step === 1 && "Helps match climate, language and everyday routine."}
          {step === 2 && "Sets fits, color harmony and your strict budget ceiling."}
          {step === 3 &&
            "Collected only to refine color undertone contrast and sleeve/hem proportions — zero attractiveness scores or trait inference."}
          {step === 4 && "Ensures recommendations respect comfort, coverage and low-effort grooming."}
        </p>

        {step === 1 && (
          <div className="formStack">
            <small>Age group (Adults 18+)</small>
            <div className="chips">
              {["18–24", "25–30", "31–39", "40+"].map((a) => (
                <button
                  key={a}
                  type="button"
                  className={dna.ageGroup === a ? "active" : ""}
                  onClick={() => onChangeDna({ ageGroup: a })}
                >
                  {a}
                </button>
              ))}
            </div>

            <small>Country / region</small>
            <div className="chips">
              {["India", "UK", "UAE", "USA", "Global"].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={dna.country === c ? "active" : ""}
                  onClick={() => onChangeDna({ country: c })}
                >
                  {c}
                </button>
              ))}
            </div>

            <small>Climate</small>
            <div className="chips">
              {["Mild", "Hot", "Humid", "Cool"].map((cl) => (
                <button
                  key={cl}
                  type="button"
                  className={climate === cl ? "active" : ""}
                  onClick={() => onUpdatePrefs({ climate: cl })}
                >
                  {cl}
                </button>
              ))}
            </div>

            <small>Lifestyle</small>
            <div className="chips">
              {["Student / Campus", "Early-Career", "Creative Studio", "Remote / Hybrid"].map((l) => (
                <button
                  key={l}
                  type="button"
                  className={dna.lifestyle === l ? "active" : ""}
                  onClick={() => onChangeDna({ lifestyle: l })}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="formStack">
            <small>Preferred style</small>
            <div className="chips">
              {["Minimalist", "Classic"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={style === st ? "active" : ""}
                  onClick={() => onUpdatePrefs({ style: st })}
                >
                  {st}
                </button>
              ))}
            </div>

            <small>Preferred colours</small>
            <div className="chips">
              {PALETTE_SWATCHES.map((sw) => (
                <button
                  key={sw.name}
                  type="button"
                  className={dna.preferredColors.includes(sw.name) ? "active" : ""}
                  onClick={() => toggleMulti("preferredColors", sw.name)}
                >
                  <i className="swatchCircle" style={{ background: sw.hex }} />
                  {sw.name}
                </button>
              ))}
            </div>

            <FitControls fit={fit} change={(nextFit) => onUpdatePrefs({ fit: nextFit })} />

            <small>Strict budget ceiling: ₹{budget.toLocaleString("en-IN")}</small>
            <input
              type="range"
              min={0}
              max={20000}
              step={500}
              value={budget}
              onChange={(e) => onUpdatePrefs({ budget: +e.target.value })}
            />
          </div>
        )}

        {step === 3 && (
          <div className="formStack">
            <p className="privacyMini">
              Why we ask: optional skin tone &amp; undertone only filter shirt colors (e.g. ivory vs optic white). Zero photos required; edit or clear anytime.
            </p>
            <small>Self-selected tone (optional)</small>
            <div className="mstGrid">
              {SKIN_TONES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select tone ${hex}`}
                  className={dna.skinToneHex === hex ? "mstBtn selected" : "mstBtn"}
                  style={{ background: hex }}
                  onClick={() => onChangeDna({ skinToneHex: dna.skinToneHex === hex ? "" : hex })}
                />
              ))}
            </div>

            <small>Undertone (optional)</small>
            <div className="chips">
              {["Cool (Silver)", "Warm (Gold)", "Neutral"].map((u) => (
                <button
                  key={u}
                  type="button"
                  className={dna.undertone === u ? "active" : ""}
                  onClick={() => onChangeDna({ undertone: dna.undertone === u ? "" : u })}
                >
                  {u}
                </button>
              ))}
            </div>

            <label>
              Height in cm (optional)
              <input
                type="number"
                min={120}
                max={230}
                placeholder="e.g. 173"
                value={dna.heightCm}
                onChange={(e) => onChangeDna({ heightCm: e.target.value })}
              />
            </label>
            <label>
              Measurements / proportions note (optional)
              <input
                maxLength={120}
                placeholder="e.g. Long torso, prefers cropped jackets"
                value={dna.proportionsNote}
                onChange={(e) => onChangeDna({ proportionsNote: e.target.value })}
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="formStack">
            <label>
              Grooming preference (optional)
              <input
                maxLength={100}
                value={dna.groomingFocus}
                onChange={(e) => onChangeDna({ groomingFocus: e.target.value })}
              />
            </label>
            <label>
              Comfort / accessibility preference (optional)
              <input
                maxLength={100}
                value={dna.comfortNote}
                onChange={(e) => onChangeDna({ comfortNote: e.target.value })}
              />
            </label>
            <label>
              Coverage preference (optional)
              <input
                maxLength={100}
                placeholder="e.g. Long sleeves preferred, modest neckline"
                value={dna.coverageNote}
                onChange={(e) => onChangeDna({ coverageNote: e.target.value })}
              />
            </label>
            <button
              type="button"
              onClick={() => onChangeDna({ skinToneHex: "", undertone: "", heightCm: "", proportionsNote: "", coverageNote: "" })}
            >
              Reset optional appearance &amp; coverage details
            </button>
          </div>
        )}

        <div className="row" style={{ marginTop: 14 }}>
          {step > 1 ? (
            <button type="button" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}>
              Back
            </button>
          ) : (
            <button type="button" onClick={onFinish}>
              Skip
            </button>
          )}
          {step < 4 ? (
            <button
              type="button"
              className="dark"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
            >
              Save &amp; Continue
            </button>
          ) : (
            <button type="button" className="dark" onClick={onFinish}>
              Finish &amp; Open Home
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
