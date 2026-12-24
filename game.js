(() => {
  const canvas = document.getElementById("gameCanvas");
  const context = canvas.getContext("2d");
  const startScreen = document.getElementById("startScreen");
  const pauseScreen = document.getElementById("pauseScreen");
  const startButton = document.getElementById("startButton");
  const pauseButton = document.getElementById("pauseButton");
  const resumeButton = document.getElementById("resumeButton");
  const timer = document.getElementById("timer");

  let running = false;
  let paused = false;
  let startedAt = 0;
  let pausedAt = 0;
  let elapsedBeforePause = 0;

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function drawPlaceholder() {
    const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#172554");
    gradient.addColorStop(0.58, "#312e81");
    gradient.addColorStop(0.581, "#1e293b");
    gradient.addColorStop(1, "#0f172a");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "rgba(129, 140, 248, 0.18)";
    for (let x = 0; x < canvas.width; x += 120) {
      context.beginPath();
      context.moveTo(x, 315);
      context.lineTo(x + 60, 220);
      context.lineTo(x + 120, 315);
      context.fill();
    }

    context.fillStyle = "#38bdf8";
    context.beginPath();
    context.arc(115, 105, 44, 0, Math.PI * 2);
    context.fill();
  }

  function setPaused(nextPaused) {
    if (!running) return;

    paused = nextPaused;
    if (paused) {
      pausedAt = performance.now();
      pauseScreen.classList.remove("is-hidden");
      pauseButton.textContent = "▶";
      pauseButton.setAttribute("aria-label", "Resume game");
    } else {
      elapsedBeforePause += performance.now() - pausedAt;
      pauseScreen.classList.add("is-hidden");
      pauseButton.textContent = "Ⅱ";
      pauseButton.setAttribute("aria-label", "Pause game");
    }
  }

  function startGame() {
    running = true;
    paused = false;
    startedAt = performance.now();
    elapsedBeforePause = 0;
    startScreen.classList.add("is-hidden");
    pauseScreen.classList.add("is-hidden");
  }

  function gameLoop(now) {
    if (running && !paused) {
      timer.textContent = formatTime(now - startedAt - elapsedBeforePause);
    }
    drawPlaceholder();
    requestAnimationFrame(gameLoop);
  }

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", () => setPaused(!paused));
  resumeButton.addEventListener("click", () => setPaused(false));

  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "p" || event.key === "Escape") {
      event.preventDefault();
      setPaused(!paused);
    }
  });

  drawPlaceholder();
  requestAnimationFrame(gameLoop);
})();
