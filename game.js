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

  const colors = ["#315ea8", "#9e1b32", "#217c67", "#6540a3", "#e7b84b"];

  function setLeadStyle(width = 5) {
    context.strokeStyle = "#09051a";
    context.lineWidth = width;
    context.lineJoin = "round";
  }

  function drawCathedralWall() {
    const wall = context.createLinearGradient(0, 0, 0, canvas.height);
    wall.addColorStop(0, "#251d3d");
    wall.addColorStop(0.68, "#17112b");
    wall.addColorStop(1, "#09051a");
    context.fillStyle = wall;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "rgba(231, 184, 75, 0.06)";
    for (let x = 0; x < canvas.width; x += 96) {
      context.fillRect(x, 0, 2, 390);
    }
    for (let y = 42; y < 390; y += 86) {
      context.fillRect(0, y, canvas.width, 2);
    }
  }

  function drawRosePetal(cx, cy, innerRadius, outerRadius, startAngle, endAngle, color) {
    const midAngle = (startAngle + endAngle) / 2;
    context.beginPath();
    context.moveTo(cx + Math.cos(startAngle) * innerRadius, cy + Math.sin(startAngle) * innerRadius);
    context.quadraticCurveTo(
      cx + Math.cos(midAngle) * outerRadius,
      cy + Math.sin(midAngle) * outerRadius,
      cx + Math.cos(endAngle) * innerRadius,
      cy + Math.sin(endAngle) * innerRadius
    );
    context.closePath();
    context.fillStyle = color;
    context.fill();
    setLeadStyle(3);
    context.stroke();

    context.save();
    context.globalAlpha = 0.24;
    context.fillStyle = "#fff4c2";
    context.beginPath();
    context.arc(
      cx + Math.cos(midAngle) * (innerRadius + outerRadius) * 0.48,
      cy + Math.sin(midAngle) * (innerRadius + outerRadius) * 0.48,
      7,
      0,
      Math.PI * 2
    );
    context.fill();
    context.restore();
  }

  function drawRoseWindow(cx, cy, radius) {
    context.save();

    context.beginPath();
    context.arc(cx, cy, radius + 22, 0, Math.PI * 2);
    context.fillStyle = "#09051a";
    context.fill();
    context.strokeStyle = "#d2a948";
    context.lineWidth = 8;
    context.stroke();

    context.beginPath();
    context.arc(cx, cy, radius + 10, 0, Math.PI * 2);
    context.strokeStyle = "#09051a";
    context.lineWidth = 18;
    context.stroke();

    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fillStyle = "#172554";
    context.fill();

    const segmentCount = 12;
    for (let i = 0; i < segmentCount; i++) {
      const start = -Math.PI / 2 + i * (Math.PI * 2 / segmentCount);
      const end = start + Math.PI * 2 / segmentCount;
      drawRosePetal(cx, cy, radius * 0.38, radius * 0.91, start, end, colors[i % colors.length]);
    }

    context.beginPath();
    context.arc(cx, cy, radius * 0.38, 0, Math.PI * 2);
    context.fillStyle = "#d9ad46";
    context.fill();
    setLeadStyle(5);
    context.stroke();

    context.beginPath();
    context.arc(cx, cy, radius * 0.19, 0, Math.PI * 2);
    context.fillStyle = "#fff1aa";
    context.fill();
    setLeadStyle(4);
    context.stroke();

    for (let i = 0; i < segmentCount; i++) {
      const angle = -Math.PI / 2 + i * (Math.PI * 2 / segmentCount);
      context.beginPath();
      context.moveTo(cx + Math.cos(angle) * radius * 0.38, cy + Math.sin(angle) * radius * 0.38);
      context.lineTo(cx + Math.cos(angle) * radius * 0.91, cy + Math.sin(angle) * radius * 0.91);
      setLeadStyle(4);
      context.stroke();
    }

    context.restore();
  }

  function drawLancet(x, y, width, height, color) {
    context.save();
    context.beginPath();
    context.moveTo(x - width / 2, y + height);
    context.lineTo(x - width / 2, y + width / 2);
    context.quadraticCurveTo(x - width / 2, y, x, y);
    context.quadraticCurveTo(x + width / 2, y, x + width / 2, y + width / 2);
    context.lineTo(x + width / 2, y + height);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    setLeadStyle(5);
    context.stroke();

    context.beginPath();
    context.moveTo(x, y + 8);
    context.lineTo(x, y + height);
    setLeadStyle(3);
    context.stroke();
    context.restore();
  }

  function drawFloor() {
    const floor = context.createLinearGradient(0, 390, 0, canvas.height);
    floor.addColorStop(0, "#17112b");
    floor.addColorStop(1, "#09051a");
    context.fillStyle = floor;
    context.fillRect(0, 390, canvas.width, canvas.height - 390);

    context.strokeStyle = "rgba(231, 184, 75, 0.18)";
    context.lineWidth = 2;
    for (let x = -300; x < canvas.width + 300; x += 120) {
      context.beginPath();
      context.moveTo(canvas.width / 2, 390);
      context.lineTo(x, canvas.height);
      context.stroke();
    }
    for (let y = 420; y < canvas.height; y += 38) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvas.width, y);
      context.stroke();
    }
  }

  function drawEnvironment() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawCathedralWall();
    drawRoseWindow(canvas.width / 2, 205, 112);
    drawLancet(170, 266, 86, 124, "#315ea8");
    drawLancet(790, 266, 86, 124, "#9e1b32");
    drawFloor();

    const light = context.createRadialGradient(canvas.width / 2, 220, 20, canvas.width / 2, 220, 340);
    light.addColorStop(0, "rgba(255, 244, 194, 0.16)");
    light.addColorStop(1, "rgba(255, 244, 194, 0)");
    context.fillStyle = light;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  const keys = new Set();
  const player = {
    x: canvas.width / 2,
    y: 472,
    width: 56,
    height: 92,
    speed: 230,
    direction: 1,
    moving: false,
    acting: false,
    actionTime: 0
  };
  let previousFrameTime = performance.now();

  function drawPlayer(now) {
    const walkPhase = player.moving ? Math.sin(now / 85) : 0;
    const bob = player.moving ? Math.abs(walkPhase) * 3 : Math.sin(now / 500) * 1.5;
    const legSwing = player.moving ? walkPhase * 8 : 0;

    context.save();
    context.translate(player.x, player.y - bob);
    context.scale(player.direction, 1);

    context.fillStyle = "rgba(0, 0, 0, 0.42)";
    context.beginPath();
    context.ellipse(0, 4, 30, 8, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#09051a";
    context.lineWidth = 8;
    context.lineCap = "round";

    context.beginPath();
    context.moveTo(-9, -18);
    context.lineTo(-10 - legSwing * 0.5, 0);
    context.moveTo(9, -18);
    context.lineTo(10 + legSwing * 0.5, 0);
    context.stroke();

    context.fillStyle = "#09051a";
    context.beginPath();
    context.ellipse(-10 - legSwing * 0.5, 2, 11, 5, -0.12, 0, Math.PI * 2);
    context.ellipse(10 + legSwing * 0.5, 2, 11, 5, 0.12, 0, Math.PI * 2);
    context.fill();

    context.beginPath();
    context.moveTo(-22, -70);
    context.quadraticCurveTo(0, -88, 22, -70);
    context.lineTo(16, -20);
    context.quadraticCurveTo(0, -12, -16, -20);
    context.closePath();
    context.fillStyle = "#315ea8";
    context.fill();
    setLeadStyle(5);
    context.stroke();

    context.fillStyle = "#217c67";
    context.beginPath();
    context.moveTo(-13, -64);
    context.lineTo(13, -64);
    context.lineTo(8, -24);
    context.lineTo(-8, -24);
    context.closePath();
    context.fill();
    setLeadStyle(2);
    context.stroke();

    context.strokeStyle = "#09051a";
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(-17, -61);
    context.lineTo(-28 - (player.acting ? 8 : 0), -38);
    context.moveTo(17, -61);
    context.lineTo(28 + (player.acting ? 8 : 0), -38);
    context.stroke();

    context.fillStyle = "#e4b98f";
    context.beginPath();
    context.arc(-28 - (player.acting ? 8 : 0), -35, 5, 0, Math.PI * 2);
    context.arc(28 + (player.acting ? 8 : 0), -35, 5, 0, Math.PI * 2);
    context.fill();

    context.beginPath();
    context.arc(0, -92, 19, 0, Math.PI * 2);
    context.fillStyle = "#e4b98f";
    context.fill();
    setLeadStyle(4);
    context.stroke();

    context.beginPath();
    context.arc(0, -99, 20, Math.PI, Math.PI * 2);
    context.fillStyle = "#6540a3";
    context.fill();
    setLeadStyle(3);
    context.stroke();

    context.fillStyle = "#09051a";
    context.beginPath();
    context.arc(-6, -93, 2, 0, Math.PI * 2);
    context.arc(6, -93, 2, 0, Math.PI * 2);
    context.fill();

    context.restore();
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
    previousFrameTime = performance.now();
    startScreen.classList.add("is-hidden");
    pauseScreen.classList.add("is-hidden");
  }

  function gameLoop(now) {
    const deltaSeconds = Math.min((now - previousFrameTime) / 1000, 0.05);
    previousFrameTime = now;

    if (running && !paused) {
      timer.textContent = formatTime(now - startedAt - elapsedBeforePause);

      const left = keys.has("ArrowLeft") || keys.has("KeyA");
      const right = keys.has("ArrowRight") || keys.has("KeyD");
      const movement = (right ? 1 : 0) - (left ? 1 : 0);
      player.moving = movement !== 0;

      if (movement !== 0) {
        player.direction = movement;
        player.x += movement * player.speed * deltaSeconds;
        player.x = Math.max(player.width / 2 + 18, Math.min(canvas.width - player.width / 2 - 18, player.x));
      }

      if (player.acting && now >= player.actionTime) {
        player.acting = false;
      }
    }
    drawEnvironment();
    drawPlayer(now);
    requestAnimationFrame(gameLoop);
  }

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", () => setPaused(!paused));
  resumeButton.addEventListener("click", () => setPaused(false));

  document.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
      event.preventDefault();
    }

    keys.add(event.code);
    if ((event.code === "Space" || event.code === "Enter") && running && !paused && !event.repeat) {
      player.acting = true;
      player.actionTime = performance.now() + 260;
    }

    if (event.key.toLowerCase() === "p" || event.key === "Escape") {
      event.preventDefault();
      if (!event.repeat) setPaused(!paused);
    }
  });

  document.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  drawEnvironment();
  drawPlayer(performance.now());
  requestAnimationFrame(gameLoop);
})();
