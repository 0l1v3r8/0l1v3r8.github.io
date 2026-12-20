/**
 * Home Page Entry Controller
 *
 * Bootstraps shared shell behaviors and enables non-sticky touch/keyboard
 * switching between the portrait and OB monogram on the business card, plus
 * flipping the card over to its QR code side.
 */

import { initSiteShell } from "../components/site-shell.js";

/**
 * Wires responsive touch and keyboard toggling for the business card portrait
 * without interfering with desktop hover or interactive links/buttons.
 */
function initBusinessCardMonogram() {
  const card = document.getElementById("business-card");
  const portrait = document.getElementById("card-portrait");
  if (!card || !portrait) {
    return;
  }

  let downPos = null;

  /**
   * Sets the explicit monogram state class and ARIA toggle state.
   *
   * @param {boolean} active
   */
  function setMonogram(active) {
    portrait.classList.toggle("is-monogram", active);
    portrait.setAttribute("aria-pressed", String(active));
  }

  // Prevent mouse clicks on the portrait from retaining sticky keyboard focus
  portrait.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") {
      event.preventDefault();
    }
  });

  document.addEventListener("pointerdown", (event) => {
    downPos = { x: event.clientX, y: event.clientY };
  });

  document.addEventListener("pointerup", (event) => {
    if (event.target.closest("a, button")) {
      setMonogram(false);
      downPos = null;
      return;
    }

    if (event.pointerType === "touch" || event.pointerType === "pen") {
      const movedTooFar =
        downPos &&
        Math.hypot(event.clientX - downPos.x, event.clientY - downPos.y) >= 10;

      if (!movedTooFar) {
        if (event.target.closest("#card-front")) {
          setMonogram(!portrait.classList.contains("is-monogram"));
        } else {
          setMonogram(false);
        }
      }
    }

    downPos = null;
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) {
      setMonogram(false);
    }
  });

  portrait.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setMonogram(!portrait.classList.contains("is-monogram"));
    }
  });
}

/**
 * Wires the corner buttons that flip the card between its front and QR sides.
 * The hidden side is `inert`, so it can't be focused, clicked, or read out.
 * Escape returns to the front.
 */
function initBusinessCardFlip() {
  const card = document.getElementById("business-card");
  const front = document.getElementById("card-front");
  const back = document.getElementById("card-back");
  if (!card || !front || !back) {
    return;
  }

  /**
   * @param {boolean} flipped
   */
  function setFlipped(flipped) {
    card.classList.toggle("is-flipped", flipped);
    front.inert = flipped;
    back.inert = !flipped;
    const visibleFace = flipped ? back : front;
    visibleFace.querySelector("[data-card-flip]").focus({ preventScroll: true });
  }

  card.addEventListener("click", (event) => {
    if (event.target.closest("[data-card-flip]")) {
      setFlipped(!card.classList.contains("is-flipped"));
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && card.classList.contains("is-flipped")) {
      setFlipped(false);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSiteShell();
  initBusinessCardMonogram();
  initBusinessCardFlip();
});
