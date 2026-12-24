(() => {
  const canvas = document.getElementById("gameCanvas");
  const context = canvas.getContext("2d");
  const startScreen = document.getElementById("startScreen");
  const pauseScreen = document.getElementById("pauseScreen");
  const startButton = document.getElementById("startButton");
  const pauseButton = document.getElementById("pauseButton");
  const resumeButton = document.getElementById("resumeButton");
  const victoryScreen = document.getElementById("victoryScreen");
  const failureScreen = document.getElementById("failureScreen");
  const victoryTitle = document.getElementById("victoryTitle");
  const victoryMessage = document.getElementById("victoryMessage");
  const nextLevelVictoryButton = document.getElementById("nextLevelVictoryButton");
  const restartVictoryButton = document.getElementById("restartVictoryButton");
  const restartFailureButton = document.getElementById("restartFailureButton");
  const levelsVictoryButton = document.getElementById("levelsVictoryButton");
  const levelsFailureButton = document.getElementById("levelsFailureButton");
  const level2Button = document.getElementById("level2Button");
  const emergencyButton = document.getElementById("emergencyButton");
  const timer = document.getElementById("timer");
  const levelIndicator = document.getElementById("levelIndicator");
  const tempoMeter = document.getElementById("tempoMeter");
  const tempoFill = document.getElementById("tempoFill");
  const scoreDisplay = document.getElementById("score");
  const emergencyWarning = document.getElementById("emergencyWarning");
  const progressLabel = document.getElementById("progressLabel");
  const progressFill = document.getElementById("progressFill");
  const levelGuideText = document.getElementById("levelGuideText");
  const tutorialChallenge = document.getElementById("tutorialChallenge");
  const tempoChallengeTitle = document.getElementById("tempoChallengeTitle");
  const tempoChallengeText = document.getElementById("tempoChallengeText");
  const beatDots = document.getElementById("beatDots");

  let running = false;
  let paused = false;
  let startedAt = 0;
  let pausedAt = 0;
  let elapsedBeforePause = 0;
  let audioContext = null;
  let lastMetronomeBeat = -1;
  const particles = [];

  function formatTime(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function ensureAudio() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioContext = new AudioContextClass();
    }
    if (audioContext?.state === "suspended") audioContext.resume();
  }

  function playTone(frequency, duration = 0.07, volume = 0.08, type = "sine") {
    ensureAudio();
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function playEmergencyWarning() {
    playTone(220, 0.16, 0.12, "sawtooth");
    window.setTimeout(() => playTone(165, 0.22, 0.12, "sawtooth"), 180);
  }

  function spawnParticles(x, y, color, count = 8) {
    const availableSlots = Math.max(0, 240 - particles.length);
    count = Math.min(count, availableSlots);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 85;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 2 + Math.random() * 4,
        color
      });
    }
  }

  function updateAndDrawParticles(deltaSeconds) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i];
      particle.life -= deltaSeconds;
      if (particle.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      particle.vy += 140 * deltaSeconds;
      particle.x += particle.vx * deltaSeconds;
      particle.y += particle.vy * deltaSeconds;
      context.save();
      context.globalAlpha = Math.min(1, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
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

  function drawFloorTiles() {
    const activeTime = running
      ? (paused ? pausedAt : performance.now()) - startedAt - elapsedBeforePause
      : 0;

    for (const tile of floorTiles) {
      if (tile.crumbled) continue;

      const warnedFor = tile.steppedAt !== null ? activeTime - tile.steppedAt : 0;
      const crumbleTime = emergencyMode ? 1100 : 2000;
      const warning = tile.steppedAt !== null ? Math.min(1, Math.max(0, warnedFor / crumbleTime)) : 0;
      context.save();
      context.fillStyle = warning > 0.72 ? "#70404a" : "#29213d";
      context.strokeStyle = "#d2a948";
      context.lineWidth = 3;
      context.fillRect(tile.x + 2, tile.y, tile.width - 4, 18);
      context.strokeRect(tile.x + 2, tile.y, tile.width - 4, 18);

      if (warning > 0) {
        context.strokeStyle = `rgba(255, 110, 127, ${0.35 + warning * 0.65})`;
        context.lineWidth = 2;
        const crackOffset = tile.width * warning;
        context.beginPath();
        context.moveTo(tile.x + crackOffset * 0.35, tile.y);
        context.lineTo(tile.x + crackOffset * 0.48, tile.y + 7);
        context.lineTo(tile.x + crackOffset * 0.42, tile.y + 18);
        context.moveTo(tile.x + crackOffset * 0.48, tile.y + 7);
        context.lineTo(tile.x + crackOffset * 0.62, tile.y + 12);
        context.stroke();
      }
      context.restore();
    }
  }

  function drawEnvironment() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawCathedralWall();
    context.save();
    context.globalAlpha = 0.48;
    drawRoseWindow(92, 198, 42);
    drawRoseWindow(868, 198, 42);
    context.restore();
    context.save();
    context.globalAlpha = 0.76;
    drawRoseWindow(canvas.width / 2, 205, 112);
    context.restore();
    drawLancet(170, 266, 86, 124, "#315ea8");
    drawLancet(790, 266, 86, 124, "#9e1b32");
    drawFloor();
    drawFloorTiles();

    const light = context.createRadialGradient(canvas.width / 2, 220, 20, canvas.width / 2, 220, 340);
    light.addColorStop(0, "rgba(255, 244, 194, 0.16)");
    light.addColorStop(1, "rgba(255, 244, 194, 0)");
    context.fillStyle = light;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  function updateLevelGuide() {
    if (!running || paused) return;

    if (currentLevel === 2) {
      if (emergencyMode) {
        levelGuideText.textContent = "Emergency: 4-beat shifts, 1.1-second floor tiles, tight shard alignment.";
        return;
      }
      if (player.x > 430 && player.x < 530) {
        levelGuideText.textContent = "Bridge zone: activate Networks 0 and 2 to align the gold platform.";
      } else if (player.x < 480) {
        levelGuideText.textContent = "West lane: cross its ledges or move to the central bridge.";
      } else {
        levelGuideText.textContent = "East lane: the ruby ledges lead toward the bridge.";
      }
      return;
    }

    let guidance = "Use the arrow keys to move along the cloister.";
    if (player.x > 760) {
      guidance = "Goal reached: continue toward the eastern window.";
    } else if (player.x > 560) {
      guidance = "Jump onto the ruby and violet ledges. Follow the gold marks.";
    } else if (player.x > 300) {
      guidance = "Press Space or Up to jump onto the next platform.";
    } else if (player.x > 170) {
      guidance = "Good. Keep moving right and use a jump when a gap appears.";
    }
    levelGuideText.textContent = guidance;
  }

  function updateTempoChallenge() {
    if (!running) return;

    const challenges = [
      {
        title: "Find the beat",
        text: "At the steady tempo, wait for the gold pulse, then jump."
      },
      {
        title: "Relax into Adagio",
        text: "The platforms are slower now. Move one beat at a time."
      },
      {
        title: "Watch the faster pulse",
        text: "The tempo is brisk: keep moving, but jump only on the gold flash."
      },
      {
        title: "Steady the pace",
        text: "Count four slow beats, then try one controlled jump."
      },
      {
        title: "Final rhythm check",
        text: "Follow the pulse and use short, timed movements."
      }
    ];
    const challenge = challenges[metronome.tempoIndex] ?? challenges[0];
    tempoChallengeTitle.textContent = challenge.title;
    tempoChallengeText.textContent = challenge.text;

    const dots = beatDots.querySelectorAll(".beat-dot");
    dots.forEach((dot, index) => {
      dot.classList.toggle("is-current", index === metronome.beatsInSegment);
    });
  }

  function updateHud() {
    levelIndicator.textContent = emergencyMode ? `L${currentLevel}E` : `L${currentLevel}`;
    tempoMeter.textContent = `${Math.round(metronome.bpm)} BPM`;
    tempoFill.style.width = `${Math.min(100, Math.max(8, metronome.bpm / 1.68))}%`;
    emergencyWarning.classList.toggle("is-hidden", !emergencyMode);

    const progress = Math.max(0, Math.min(100, (player.x / canvas.width) * 100));
    progressFill.style.width = `${progress}%`;
    progressLabel.textContent = `Progress ${Math.round(progress)}%`;
    scoreDisplay.textContent = String(Math.floor(progress * 10)).padStart(4, "0");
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
    actionTime: 0,
    velocityY: 0,
    grounded: true,
    standingPlatform: null
  };

  let platforms = [
    { x: 95, y: 398, width: 190, height: 18, color: "#315ea8", baseX: 95, baseY: 398, network: 2, movement: null },
    { x: 365, y: 340, width: 180, height: 18, color: "#217c67", baseX: 365, baseY: 340, network: 0, movement: { axis: "x", distance: 90, cadence: 1, phase: 0.2 } },
    { x: 625, y: 398, width: 205, height: 18, color: "#9e1b32", baseX: 625, baseY: 398, network: 1, movement: { axis: "y", distance: 48, cadence: 2, phase: 1.4 } },
    { x: 760, y: 292, width: 145, height: 18, color: "#6540a3", baseX: 760, baseY: 292, network: 0, movement: { axis: "x", distance: 55, cadence: 1, phase: 2.1 } },
    { x: 120, y: 278, width: 160, height: 18, color: "#e7b84b", baseX: 120, baseY: 278, network: 2, movement: null }
  ];
  let currentLevel = 1;

  const level2Platforms = [
    { x: 70, y: 410, width: 145, height: 18, color: "#315ea8", baseX: 70, baseY: 410, network: 2, movement: null, lane: "west" },
    { x: 245, y: 345, width: 150, height: 18, color: "#217c67", baseX: 245, baseY: 345, network: 0, movement: { axis: "x", distance: 55, cadence: 1, phase: 0.2 }, lane: "west" },
    { x: 515, y: 410, width: 145, height: 18, color: "#9e1b32", baseX: 515, baseY: 410, network: 1, movement: { axis: "y", distance: 38, cadence: 2, phase: 1.1 }, lane: "east" },
    { x: 720, y: 330, width: 155, height: 18, color: "#6540a3", baseX: 720, baseY: 330, network: 0, movement: { axis: "x", distance: 48, cadence: 1, phase: 2.2 }, lane: "east" },
    { x: 390, y: 285, width: 180, height: 18, color: "#e7b84b", baseX: 390, baseY: 285, network: 2, movement: { axis: "y", distance: 42, cadence: 1, phase: 0.8 }, dualTargets: [0, 2], lane: "bridge" }
  ];

  const level1Platforms = platforms.map((platform) => ({ ...platform }));

  const floorY = 472;
  const floorTileWidth = 120;
  const floorTiles = Array.from({ length: Math.ceil(canvas.width / floorTileWidth) }, (_, index) => ({
    x: index * floorTileWidth,
    y: floorY,
    width: floorTileWidth,
    height: canvas.height - floorY,
    steppedAt: null,
    crumbled: false
  }));

  const symmetryAxes = {
    vertical: { id: "vertical", x: canvas.width / 2, label: "Vertical axis" },
    horizontal: { id: "horizontal", y: 270, label: "Horizontal axis" }
  };

  const symmetryShards = [
    { network: 0, x: 330, y: 505, homeX: 270, homeY: 505, socketX: 330, socketY: 505, radius: 16, color: "#217c67", active: true, dragging: false },
    { network: 1, x: 480, y: 505, homeX: 480, homeY: 505, socketX: 480, socketY: 505, radius: 16, color: "#9e1b32", active: true, dragging: false },
    { network: 2, x: 630, y: 505, homeX: 690, homeY: 505, socketX: 630, socketY: 505, radius: 16, color: "#e7b84b", active: true, dragging: false }
  ];
  let draggedShard = null;
  let previousFrameTime = performance.now();
  let emergencyMode = false;
  let lastLevel = 1;
  beatDots.innerHTML = Array.from({ length: 8 }, (_, index) =>
    `<span class="beat-dot" data-beat="${index}" aria-hidden="true"></span>`
  ).join("");
  const metronome = {
    bpm: 96,
    targetBpm: 96,
    tempoIndex: 0,
    elapsed: 0,
    beat: 0,
    beatProgress: 0,
    beatsInSegment: 0,
    beatsPerSegment: 8,
    phase: 0,
    beatDuration: 60000 / 96,
    tempoSequence: [96, 72, 120, 84, 108],
    tempoAtBeat: 0,
    tempoLabel: "Steady"
  };

  function updateMetronome(deltaSeconds) {
    const tempoBlend = 1 - Math.pow(0.001, deltaSeconds);
    metronome.bpm += (metronome.targetBpm - metronome.bpm) * tempoBlend;

    let remainingMilliseconds = deltaSeconds * 1000;
    metronome.elapsed += remainingMilliseconds;

    while (remainingMilliseconds > 0) {
      metronome.beatDuration = 60000 / metronome.bpm;
      const millisecondsToBeat = metronome.beatDuration - metronome.beatProgress;

      if (remainingMilliseconds < millisecondsToBeat) {
        metronome.beatProgress += remainingMilliseconds;
        remainingMilliseconds = 0;
      } else {
        remainingMilliseconds -= millisecondsToBeat;
        metronome.beatProgress = 0;
        metronome.beat += 1;
        metronome.beatsInSegment += 1;
        if (metronome.beat !== lastMetronomeBeat) {
          lastMetronomeBeat = metronome.beat;
          playTone(metronome.beatsInSegment === 1 ? 880 : 660, 0.055, 0.045, "square");
          spawnParticles(canvas.width / 2, 78, "#fff1aa", 3);
        }

        if (metronome.beatsInSegment >= metronome.beatsPerSegment) {
          metronome.tempoAtBeat += 1;
          metronome.beatsInSegment = 0;
          metronome.tempoIndex = metronome.tempoAtBeat % metronome.tempoSequence.length;
          metronome.targetBpm = emergencyMode
            ? [132, 156, 144, 168, 120][metronome.tempoIndex]
            : metronome.tempoSequence[metronome.tempoIndex];
          metronome.tempoLabel = metronome.targetBpm < 90 ? "Adagio" : metronome.targetBpm > 105 ? "Allegro" : "Steady";
        }
      }
    }

    metronome.beatDuration = 60000 / metronome.bpm;
    metronome.phase = metronome.beatProgress / metronome.beatDuration;
  }

  function updatePlatforms() {
    for (const platform of platforms) {
      platform.previousX = platform.x;
      platform.previousY = platform.y;
      if (!platform.movement) continue;

      const networkActive = platform.dualTargets
        ? platform.dualTargets.every((network) => symmetryShards.find((shard) => shard.network === network)?.active)
        : symmetryShards.find((shard) => shard.network === platform.network)?.active !== false;
      const synchronizedPhase = metronome.phase * Math.PI * 2 * platform.movement.cadence + platform.movement.phase;
      const offset = networkActive
        ? Math.sin(synchronizedPhase) * platform.movement.distance
        : 0;
      if (platform.movement.axis === "x") {
        platform.x = platform.baseX + offset;
      } else {
        platform.y = platform.baseY + offset;
      }
    }
  }

  function calculatePlatformAlignment(platform) {
    if (!platform.movement) {
      return { axis: null, offset: 0, score: 100, aligned: true };
    }

    if (platform.movement.axis === "x") {
      const centerX = platform.x + platform.width / 2;
      const offset = centerX - symmetryAxes.vertical.x;
      const score = Math.max(0, 100 - Math.abs(offset) / 2);
      return {
        axis: symmetryAxes.vertical,
        offset,
        score,
        aligned: Math.abs(offset) <= (emergencyMode ? 28 : 50)
      };
    }

    const centerY = platform.y + platform.height / 2;
    const offset = centerY - symmetryAxes.horizontal.y;
    const score = Math.max(0, 100 - Math.abs(offset) * 2);
    return {
      axis: symmetryAxes.horizontal,
      offset,
      score,
      aligned: Math.abs(offset) <= (emergencyMode ? 14 : 25)
    };
  }

  function detectSymmetryMisalignment() {
    let misalignedPlatforms = 0;
    let inactiveNetworks = 0;

    for (const platform of platforms) {
      const alignment = calculatePlatformAlignment(platform);
      platform.alignment = alignment;
      if (!alignment.aligned) misalignedPlatforms += 1;

      const networkShard = symmetryShards.find((shard) => shard.network === platform.network);
      if (!networkShard?.active) platform.networkMisaligned = true;
      else platform.networkMisaligned = false;
    }

    for (const shard of symmetryShards) {
      if (!shard.active) inactiveNetworks += 1;
    }

    const misaligned = misalignedPlatforms > 0 || inactiveNetworks > 0;
    return { misaligned, misalignedPlatforms, inactiveNetworks };
  }

  function drawSymmetryAxes() {
    context.save();
    context.setLineDash([10, 12]);
    context.lineWidth = 2;
    context.strokeStyle = "rgba(231, 184, 75, 0.28)";
    context.beginPath();
    context.moveTo(symmetryAxes.vertical.x, 0);
    context.lineTo(symmetryAxes.vertical.x, canvas.height);
    context.moveTo(0, symmetryAxes.horizontal.y);
    context.lineTo(canvas.width, symmetryAxes.horizontal.y);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "rgba(255, 243, 189, 0.72)";
    context.font = "700 9px Trebuchet MS";
    context.textAlign = "left";
    context.fillText("V AXIS", symmetryAxes.vertical.x + 8, 88);
    context.fillText("H AXIS", 8, symmetryAxes.horizontal.y - 8);
    context.restore();
  }

  function drawLevel2Lanes() {
    if (currentLevel !== 2) return;

    context.save();
    context.setLineDash([14, 10]);
    context.strokeStyle = "rgba(231, 184, 75, 0.62)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(480, 390);
    context.lineTo(480, 100);
    context.moveTo(480, 390);
    context.lineTo(480, 472);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "#fff3bd";
    context.font = "700 10px Trebuchet MS";
    context.textAlign = "center";
    context.fillText("WEST LANE", 240, 110);
    context.fillText("EAST LANE", 720, 110);
    context.fillStyle = "#e7b84b";
    context.fillText("DUAL-TARGET BRIDGE", 480, 252);
    context.restore();
  }

  function drawSymmetryStatus() {
    const status = detectSymmetryMisalignment();
    context.save();
    context.fillStyle = "rgba(9, 5, 26, 0.82)";
    context.strokeStyle = status.misaligned ? "#ff6e7f" : "#55d6a8";
    context.lineWidth = 2;
    context.fillRect(12, 82, 180, 46);
    context.strokeRect(12, 82, 180, 46);
    context.fillStyle = status.misaligned ? "#ff9aa6" : "#91ecc9";
    context.font = "700 11px Trebuchet MS";
    context.textAlign = "left";
    context.fillText(status.misaligned ? "SYMMETRY MISALIGNED" : "SYMMETRY ALIGNED", 22, 101);
    context.fillStyle = "#fff3bd";
    context.font = "700 9px Trebuchet MS";
    context.fillText(`${status.misalignedPlatforms} platform(s) / ${status.inactiveNetworks} inactive`, 22, 118);
    context.restore();
  }

  function drawMetronome() {
    const cx = 885;
    const cy = 58;
    const pulse = metronome.phase < 0.12 ? 1 + (0.12 - metronome.phase) * 1.8 : 1;

    context.save();
    context.translate(cx, cy);
    context.rotate(Math.sin(metronome.phase * Math.PI * 2) * 0.42);
    context.fillStyle = "#09051a";
    context.strokeStyle = "#d2a948";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(0, 34);
    context.lineTo(-18, -28);
    context.lineTo(18, -28);
    context.closePath();
    context.fill();
    context.stroke();

    context.beginPath();
    context.arc(0, -8, 7 * pulse, 0, Math.PI * 2);
    context.fillStyle = "#fff1aa";
    context.fill();

    context.beginPath();
    context.moveTo(0, -8);
    context.lineTo(0, 30);
    context.strokeStyle = "#09051a";
    context.lineWidth = 5;
    context.stroke();
    context.restore();

    context.fillStyle = "#fff3bd";
    context.font = "700 12px Trebuchet MS";
    context.textAlign = "center";
    context.fillText(`${Math.round(metronome.bpm)} BPM`, cx, cy + 52);
    context.fillStyle = "#e7b84b";
    context.font = "700 9px Trebuchet MS";
    context.fillText(metronome.tempoLabel, cx, cy + 66);
    context.fillStyle = "rgba(255, 243, 189, 0.78)";
    context.font = "700 8px Trebuchet MS";
    context.fillText(`Beat ${metronome.beatsInSegment + 1}/${metronome.beatsPerSegment}`, cx, cy + 78);
  }

  function drawShardNetwork() {
    context.save();
    drawLevel2Lanes();
    drawSymmetryAxes();
    context.setLineDash([8, 8]);
    context.lineWidth = 2;
    context.strokeStyle = "rgba(231, 184, 75, 0.32)";
    context.beginPath();
    context.moveTo(symmetryShards[0].x, symmetryShards[0].y);
    context.lineTo(canvas.width / 2, 505);
    context.lineTo(symmetryShards[2].x, symmetryShards[2].y);
    context.stroke();
    context.setLineDash([]);

    for (const shard of symmetryShards) {
      context.beginPath();
      context.arc(shard.socketX, shard.socketY, 23, 0, Math.PI * 2);
      context.fillStyle = shard.active ? "rgba(231, 184, 75, 0.18)" : "rgba(9, 5, 26, 0.75)";
      context.fill();
      context.strokeStyle = "#d2a948";
      context.lineWidth = 3;
      context.stroke();

      context.save();
      context.translate(shard.x, shard.y);
      const shardPulse = shard.active ? 1 + metronome.phase * 0.08 : 1;
      context.scale(shardPulse, shardPulse);
      context.rotate(Math.PI / 4 + (shard.dragging ? performance.now() / 700 : metronome.phase * 0.18));
      context.beginPath();
      context.moveTo(0, -shard.radius);
      context.lineTo(shard.radius * 0.72, 0);
      context.lineTo(0, shard.radius);
      context.lineTo(-shard.radius * 0.72, 0);
      context.closePath();
      context.fillStyle = shard.color;
      context.fill();
      context.strokeStyle = "#09051a";
      context.lineWidth = 4;
      context.stroke();
      context.restore();
    }
    context.restore();
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const height = platform.height;
      const movementPulse = Math.abs(Math.sin(metronome.phase * Math.PI * 2));
      context.save();
      context.fillStyle = platform.color;
      context.strokeStyle = "#09051a";
      context.lineWidth = 5;
      context.shadowColor = platform.movement ? "rgba(231, 184, 75, 0.55)" : "transparent";
      context.shadowBlur = platform.movement ? 4 + movementPulse * 10 : 0;
      context.beginPath();
      context.rect(platform.x, platform.y, platform.width, height);
      context.fill();
      context.stroke();

      context.globalAlpha = 0.28;
      context.fillStyle = "#fff4c2";
      for (let x = platform.x + 12; x < platform.x + platform.width; x += 32) {
        context.beginPath();
        context.moveTo(x, platform.y + 2);
        context.lineTo(x + 18, platform.y + 2);
        context.lineTo(x + 10, platform.y + height - 3);
        context.closePath();
        context.fill();
      }
      context.restore();
    }
  }

  function resolvePlatformCollisions(previousY, previousX) {
    const playerLeft = player.x - player.width / 2;
    const playerRight = player.x + player.width / 2;
    const playerTop = player.y - player.height;
    const playerBottom = player.y;

    for (const platform of platforms) {
      const platformRight = platform.x + platform.width;
      const platformBottom = platform.y + platform.height;
      const overlapsX = playerRight > platform.x && playerLeft < platformRight;
      const overlapsY = playerBottom > platform.y && playerTop < platformBottom;

      if (!overlapsX || !overlapsY) continue;

      const previousBottom = previousY;
      const previousTop = previousY - player.height;

      if (player.velocityY >= 0 && previousBottom <= platform.y + 2) {
        player.y = platform.y;
        player.velocityY = 0;
        player.grounded = true;
        player.standingPlatform = platform;
        continue;
      }

      if (player.velocityY < 0 && previousTop >= platformBottom - 2) {
        player.y = platformBottom + player.height;
        player.velocityY = 0;
        continue;
      }

      if (previousX + player.width / 2 <= platform.x) {
        player.x = platform.x - player.width / 2;
      } else if (previousX - player.width / 2 >= platformRight) {
        player.x = platformRight + player.width / 2;
      }
    }
  }

  function activeGameTime(now) {
    return now - startedAt - elapsedBeforePause;
  }

  function floorTileAtPlayer() {
    const playerLeft = player.x - player.width / 2;
    const playerRight = player.x + player.width / 2;
    return floorTiles.find((tile) =>
      !tile.crumbled &&
      playerRight > tile.x &&
      playerLeft < tile.x + tile.width
    );
  }

  function updateFloorTiles(now) {
    const elapsed = activeGameTime(now);
    const crumbleTime = emergencyMode ? 1100 : 2000;
    for (const tile of floorTiles) {
      if (!tile.crumbled && tile.steppedAt !== null && elapsed - tile.steppedAt >= crumbleTime) {
        tile.crumbled = true;
      }
    }
  }

  function resolveFloorCollision(previousY, now) {
    if (player.y < floorY && previousY < floorY) return;

    const tile = floorTileAtPlayer();
    if (tile && player.velocityY >= 0 && previousY <= floorY + 2 && player.y >= floorY) {
      player.y = floorY;
      player.velocityY = 0;
      player.grounded = true;
      player.standingPlatform = null;

      if (tile.steppedAt === null) {
        tile.steppedAt = activeGameTime(now);
      }
    }
  }

  function updatePlayerPhysics(deltaSeconds, now) {
    const previousY = player.y;
    const previousX = player.x;

    if (player.standingPlatform) {
      const platform = player.standingPlatform;
      if (platform.movement?.axis === "x") {
        player.x += platform.x - (platform.previousX ?? platform.x);
      }
      if (player.y > platform.y + 1 || player.x + player.width / 2 <= platform.x || player.x - player.width / 2 >= platform.x + platform.width) {
        player.standingPlatform = null;
        player.grounded = false;
      }
    }

    player.velocityY += 1100 * deltaSeconds;
    player.y += player.velocityY * deltaSeconds;
    player.grounded = false;

    resolvePlatformCollisions(previousY, previousX);
    resolveFloorCollision(previousY, now);

    if (player.acting && now >= player.actionTime) {
      player.acting = false;
    }
  }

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
      tutorialChallenge.classList.add("is-hidden");
      pauseButton.textContent = "▶";
      pauseButton.setAttribute("aria-label", "Resume game");
    } else {
      elapsedBeforePause += performance.now() - pausedAt;
      pauseScreen.classList.add("is-hidden");
      tutorialChallenge.classList.remove("is-hidden");
      pauseButton.textContent = "Ⅱ";
      pauseButton.setAttribute("aria-label", "Pause game");
    }
  }

  function startGame(level = 1, emergency = false) {
    running = true;
    paused = false;
    currentLevel = level;
    lastLevel = level;
    emergencyMode = emergency;
    victoryScreen.classList.add("is-hidden");
    failureScreen.classList.add("is-hidden");
    document.querySelector(".game-stage").classList.toggle("emergency-active", emergency);
    platforms = (level === 2 ? level2Platforms : level1Platforms).map((platform) => ({ ...platform }));
    startedAt = performance.now();
    metronome.elapsed = 0;
    metronome.beat = 0;
    metronome.beatProgress = 0;
    metronome.beatsInSegment = 0;
    metronome.phase = 0;
    metronome.bpm = 96;
    metronome.targetBpm = 96;
    metronome.tempoIndex = 0;
    metronome.tempoAtBeat = 0;
    metronome.tempoLabel = "Steady";
    metronome.beatsPerSegment = emergency ? 4 : 8;
    beatDots.innerHTML = Array.from({ length: metronome.beatsPerSegment }, (_, index) =>
      `<span class="beat-dot" data-beat="${index}" aria-hidden="true"></span>`
    ).join("");
    beatDots.style.gridTemplateColumns = `repeat(${metronome.beatsPerSegment}, 1fr)`;
    if (emergency) {
      metronome.bpm = 132;
      metronome.targetBpm = 132;
    }
    metronome.beatDuration = 60000 / metronome.bpm;
    player.x = canvas.width / 2;
    player.y = floorY;
    player.velocityY = 0;
    player.grounded = true;
    player.standingPlatform = null;
    elapsedBeforePause = 0;
    for (const tile of floorTiles) {
      tile.steppedAt = null;
      tile.crumbled = false;
    }
    previousFrameTime = performance.now();
    startScreen.classList.add("is-hidden");
    pauseScreen.classList.add("is-hidden");
    tutorialChallenge.classList.remove("is-hidden");
    ensureAudio();
    if (emergency) playEmergencyWarning();
    lastMetronomeBeat = -1;
    updateHud();
    document.querySelector(".level-guide-label").textContent = emergency ? `Level ${level} · Emergency` : `Level ${level}`;
    levelGuideText.textContent = level === 2
      ? emergency
        ? "Emergency: align both networks within tighter tolerances and keep moving."
        : "Choose west or east, then align both target networks for the bridge."
      : "Use the arrow keys to move along the cloister.";
  }

  function showVictory() {
    if (!running) return;
    running = false;
    victoryTitle.textContent = emergencyMode ? "Emergency route stabilized" : `Level ${currentLevel} complete`;
    victoryMessage.textContent = emergencyMode
      ? "You survived the fast tempo and unstable floor."
      : "The symmetry network is stable and the route is open.";
    nextLevelVictoryButton.hidden = emergencyMode || currentLevel !== 1;
    victoryScreen.classList.remove("is-hidden");
  }

  function showFailure(reason = "Reset the route and try the timing again.") {
    if (!running) return;
    running = false;
    document.getElementById("failureMessage").textContent = reason;
    failureScreen.classList.remove("is-hidden");
  }

  function showLevelSelect() {
    victoryScreen.classList.add("is-hidden");
    failureScreen.classList.add("is-hidden");
    running = false;
    emergencyMode = false;
    document.querySelector(".game-stage").classList.remove("emergency-active");
    tutorialChallenge.classList.add("is-hidden");
    updateHud();
    startScreen.classList.remove("is-hidden");
  }

  function checkLevelEnd(now) {
    if (!running || paused) return;
    if (player.x >= 895) {
      showVictory();
      return;
    }
    if (player.y > canvas.height + 40) {
      showFailure("You fell beyond the stage. Reset and watch the floor tiles.");
    }
  }

  function gameLoop(now) {
    const deltaSeconds = Math.min((now - previousFrameTime) / 1000, 0.05);
    previousFrameTime = now;

    if (running && !paused) {
      updateMetronome(deltaSeconds);
      updatePlatforms();
      updateFloorTiles(now);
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

      updatePlayerPhysics(deltaSeconds, now);
      updateLevelGuide();
      updateTempoChallenge();
      updateHud();
      checkLevelEnd(now);
    }
    drawEnvironment();
    drawPlatforms();
    drawShardNetwork();
    drawSymmetryStatus();
    drawMetronome();
    drawPlayer(now);
    updateAndDrawParticles(deltaSeconds);
    requestAnimationFrame(gameLoop);
  }

  startButton.addEventListener("click", () => startGame(1));
  level2Button.addEventListener("click", () => startGame(2));
  emergencyButton.addEventListener("click", () => startGame(2, true));
  nextLevelVictoryButton.addEventListener("click", () => startGame(2));
  restartVictoryButton.addEventListener("click", () => startGame(lastLevel, emergencyMode));
  restartFailureButton.addEventListener("click", () => startGame(lastLevel, emergencyMode));
  levelsVictoryButton.addEventListener("click", showLevelSelect);
  levelsFailureButton.addEventListener("click", showLevelSelect);
  pauseButton.addEventListener("click", () => setPaused(!paused));
  resumeButton.addEventListener("click", () => setPaused(false));

  document.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
      event.preventDefault();
    }

    if (event.code === "KeyR" && !event.repeat) {
      event.preventDefault();
      startGame(lastLevel, emergencyMode);
      return;
    }

    keys.add(event.code);
    if ((event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") && running && !paused && !event.repeat && player.grounded) {
      player.velocityY = -540;
      player.grounded = false;
      player.standingPlatform = null;
      ensureAudio();
      playTone(330, 0.08, 0.055, "triangle");
      spawnParticles(player.x, player.y - 8, "#fff3bd", 5);
    }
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

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function updateShardState(shard) {
    const distanceToSocket = Math.hypot(shard.x - shard.socketX, shard.y - shard.socketY);
    shard.active = distanceToSocket <= 42;
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!running || paused) return;
    const point = canvasPoint(event);
    const shard = symmetryShards.find((item) => Math.hypot(point.x - item.x, point.y - item.y) <= item.radius + 12);
    if (!shard) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    draggedShard = shard;
    shard.dragging = true;
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!draggedShard) return;
    const point = canvasPoint(event);
    draggedShard.x = Math.max(draggedShard.radius, Math.min(canvas.width - draggedShard.radius, point.x));
    draggedShard.y = Math.max(draggedShard.radius, Math.min(canvas.height - draggedShard.radius, point.y));
  });

  function releaseShard(event) {
    if (!draggedShard) return;
    updateShardState(draggedShard);
    if (!draggedShard.active) {
      draggedShard.x = draggedShard.homeX;
      draggedShard.y = draggedShard.homeY;
      updateShardState(draggedShard);
    }
    draggedShard.dragging = false;
    draggedShard = null;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  canvas.addEventListener("pointerup", releaseShard);
  canvas.addEventListener("pointercancel", releaseShard);

  const shardSliders = [...document.querySelectorAll(".shard-control input[type='range'][data-shard]")];

  function syncShardSlider(shard, index) {
    const slider = shardSliders[index];
    if (slider) slider.value = String(Math.round(shard.x));
  }

  shardSliders.forEach((slider) => {
    const index = Number(slider.dataset.shard);
    const shard = symmetryShards[index];
    if (!shard) return;

    slider.addEventListener("input", () => {
      shard.x = Number(slider.value);
      shard.y = shard.socketY;
      updateShardState(shard);

      if (Math.abs(shard.x - shard.socketX) <= 42) {
        shard.x = shard.socketX;
        shard.active = true;
      }
      if (!shard.active) {
        shard.y = shard.socketY;
      }
    });

    slider.addEventListener("change", () => {
      updateShardState(shard);
      if (!shard.active) {
        shard.x = shard.homeX;
        shard.y = shard.homeY;
        updateShardState(shard);
      } else {
        shard.x = shard.socketX;
        shard.y = shard.socketY;
        shard.active = true;
      }
      syncShardSlider(shard, index);
    });
  });

  setInterval(() => {
    symmetryShards.forEach((shard, index) => syncShardSlider(shard, index));
  }, 100);

  drawEnvironment();
  drawPlayer(performance.now());
  requestAnimationFrame(gameLoop);
})();
