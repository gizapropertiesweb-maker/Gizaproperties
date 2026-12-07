import { useEffect, useRef, useState } from "react";
import progressOne from "./assets/rebero-progress-1.webp";
import progressTwo from "./assets/rebero-progress-2.webp";
import progressThree from "./assets/rebero-progress-3.webp";
import progressFour from "./assets/rebero-progress-4.webp";
import proposedExterior from "./assets/rebero-progress-5.jpg";

const constructionFrames = [
  { image: progressThree, stageLabel: "Site preparation & foundations" },
  { image: progressFour, stageLabel: "Structural frame underway" },
  { image: progressTwo, stageLabel: "Concrete structure taking shape" },
  { image: progressOne, stageLabel: "Masonry walls in progress" },
  {
    image: proposedExterior,
    isVisualization: true,
    stageLabel: "Proposed exterior · design visualization",
  },
];

function setFrameOpacity(frames, fromIndex, toIndex, blend) {
  frames.forEach((frame, index) => {
    if (!frame) return;
    const opacity = fromIndex === toIndex
      ? Number(index === fromIndex)
      : index === fromIndex
        ? 1 - blend
        : index === toIndex
          ? blend
          : 0;
    frame.style.opacity = opacity.toFixed(3);
  });
}

export default function ConstructionStory() {
  const sectionRef = useRef(null);
  const frameRefs = useRef([]);
  const [activeStage, setActiveStage] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    if (prefersReducedMotion) {
      setFrameOpacity(frameRefs.current, constructionFrames.length - 1, constructionFrames.length - 1, 1);
      setActiveStage(constructionFrames.length - 1);
      return undefined;
    }
    function updateProgress() {
      const sectionTop = section.getBoundingClientRect().top;
      const scrollRange = Math.max(section.offsetHeight - window.innerHeight, 1);
      const progress = Math.min(1, Math.max(0, -sectionTop / scrollRange));
      const scaledProgress = progress * constructionFrames.length;
      const fromIndex = Math.min(Math.floor(scaledProgress), constructionFrames.length - 1);
      const toIndex = Math.min(fromIndex + 1, constructionFrames.length - 1);
      const blend = toIndex === fromIndex ? 1 : scaledProgress - fromIndex;

      section.style.setProperty("--construction-progress", progress.toFixed(4));
      setFrameOpacity(frameRefs.current, fromIndex, toIndex, blend);
      setActiveStage((currentStage) => currentStage === fromIndex ? currentStage : fromIndex);
    }

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [prefersReducedMotion]);

  const currentFrame = constructionFrames[activeStage];
  const stageNumber = String(activeStage + 1).padStart(2, "0");

  return (
    <section
      ref={sectionRef}
      className={`construction-story${prefersReducedMotion ? " is-static" : ""}`}
      id="construction-story"
      aria-labelledby="construction-story-title"
    >
      <div className="construction-story-sticky">
        <div className="construction-story-copy">
          <p className="eyebrow eyebrow-dark"><span /> A build in Rebero</p>
          <h2 id="construction-story-title">From the site to a vision of home.</h2>
          <p className="construction-story-intro">
            Scroll through the construction photos toward the proposed design.
          </p>
          <div className="construction-stage" aria-live="polite" aria-atomic="true">
            <span className="construction-stage-number">{stageNumber} / 05</span>
            <p>{currentFrame.stageLabel}</p>
          </div>
          <p className="construction-story-note">
            Construction photos provided by Giza Properties. The final image is a
            design visualization, not a photograph of the completed home.
          </p>
        </div>
        <figure className="construction-story-visual">
          <div className="construction-story-image">
            {constructionFrames.map((frame, index) => (
              <img
                key={frame.image}
                ref={(element) => { frameRefs.current[index] = element; }}
                className="construction-story-frame"
                src={frame.image}
                alt=""
                aria-hidden="true"
                decoding="async"
                fetchPriority={index === 0 ? "high" : "auto"}
              />
            ))}
            {currentFrame.isVisualization && (
              <span className="construction-visualization-tag">Design visualization</span>
            )}
          </div>
          <figcaption className="construction-story-caption">
            <span>Rebero · Construction story</span>
            <span>{currentFrame.isVisualization ? "Proposed exterior" : `Progress ${stageNumber} of 05`}</span>
          </figcaption>
          <div className="construction-story-progress" aria-hidden="true">
            <span />
          </div>
        </figure>
      </div>
    </section>
  );
}
