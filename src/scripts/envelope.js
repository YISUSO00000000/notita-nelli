function spawnSparkles(container, count = 16) {
  if (!container || container.dataset.populated) return;
  container.dataset.populated = "true";

  const glyphs = ["♡", "·"];

  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "sparkle";
    el.textContent = glyphs[i % glyphs.length];
    el.style.left = `${6 + Math.random() * 88}%`;
    el.style.top = `${8 + Math.random() * 78}%`;
    el.style.setProperty("--size", `${11 + Math.random() * 11}px`);
    el.style.setProperty("--dur", `${3.8 + Math.random() * 3.5}s`);
    el.style.setProperty("--delay", `${(Math.random() * 3).toFixed(2)}s`);
    container.appendChild(el);
  }
}

function initEnvelope() {
  const experience = document.querySelector("#experience");
  const envelope = document.querySelector("#envelope");
  const hint = document.querySelector("#openHint");
  const sparkles = document.querySelector("#sparkles");
  const letterSparkles = document.querySelector("#letterSparkles");
  const replayBtn = document.querySelector("#replayBtn");
  const letterScreen = document.querySelector("#letterScreen");

  if (!experience || !envelope || envelope.dataset.initialized) return;

  envelope.dataset.initialized = "true";
  spawnSparkles(sparkles, 16);
  spawnSparkles(letterSparkles, 14);

  let step = 0;
  let canContinue = false;
  let timers = [];

  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  function handleOpen() {
    if (step === 0) {
      step = 1;
      experience.classList.add("opening");

      if (hint) {
        hint.textContent = "♡ Ya casi... toca otra vez ♥";
      }

      timers.push(
        window.setTimeout(() => {
          canContinue = true;
        }, 850)
      );
      return;
    }

    if (step === 1 && canContinue) {
      step = 2;
      experience.classList.add("leaving");

      timers.push(
        window.setTimeout(() => {
          experience.classList.add("finished");
          experience.classList.remove("leaving");
          letterScreen?.setAttribute("aria-hidden", "false");
          if (letterScreen) letterScreen.scrollTop = 0;
        }, 720)
      );
    }
  }

  function handleReplay(event) {
    event.stopPropagation();
    clearTimers();
    step = 0;
    canContinue = false;

    letterScreen?.setAttribute("aria-hidden", "true");
    experience.classList.remove("finished", "leaving", "opening");

    if (hint) {
      hint.innerHTML = "TOCA PARA ABRIR";
    }
  }

  envelope.addEventListener("click", handleOpen);

  envelope.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpen();
    }
  });

  replayBtn?.addEventListener("click", handleReplay);
}

initEnvelope();
document.addEventListener("astro:page-load", initEnvelope);


;(() => {
  const modal = document.getElementById("confirm-reply-modal");
  const choiceText = document.getElementById("confirm-reply-choice");
  const btnCancel = document.getElementById("confirm-reply-cancel");
  const btnYes = document.getElementById("confirm-reply-yes");
  if (!modal || !btnCancel || !btnYes) return;

  let pendingValue = null;
  let pendingBtn = null;
  let locked = false;

  const optionButtons = Array.from(document.querySelectorAll("button")).filter((b) => {
    const t = (b.textContent || "").trim();
    return /sí,\s*me encantaría|no,\s*gracias/i.test(t);
  });

  const closeModal = () => {
    modal.hidden = true;
    pendingValue = null;
    pendingBtn = null;
  };

  optionButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (locked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pendingValue = (btn.textContent || "").trim();
      pendingBtn = btn;
      if (choiceText) choiceText.textContent = pendingValue;
      modal.hidden = false;
    }, true);
  });

  btnCancel.addEventListener("click", closeModal);

  btnYes.addEventListener("click", async () => {
    if (!pendingValue || locked) return;
    btnYes.disabled = true;
    btnCancel.disabled = true;
    try {
      if (typeof window.guardarRespuestaNelli === "function") {
        await window.guardarRespuestaNelli(pendingValue);
      } else if (window.supabaseClient) {
        await window.supabaseClient
          .from("respuestas_nelli")
          .insert([{ respuesta: pendingValue }]);
      }
      locked = true;
      optionButtons.forEach((b) => {
        b.disabled = true;
        if (b !== pendingBtn) b.style.opacity = "0.45";
      });
      if (choiceText) choiceText.textContent = "Listo, se guardó tu respuesta.";
      btnCancel.hidden = true;
      btnYes.textContent = "Cerrado";
      btnYes.disabled = false;
      btnYes.onclick = closeModal;
    } catch (err) {
      console.error(err);
      if (choiceText) choiceText.textContent = "No se pudo guardar, intenta de nuevo.";
      btnYes.disabled = false;
      btnCancel.disabled = false;
    }
  });
})();
