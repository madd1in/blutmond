/* =================== ICE CAVERNS TOWER SLIDE ===================
   Ultra-vertical Buntglas-Tower für BLUTMOND
   Anor Londo-Style descent mit Peitscheneinhaken, Kronleuchtern, Lawine
   ============================================================== */

// Ice Tower State (add after line 179, after global variables)
let iceTowerActive = false;
let iceTowerProgress = 0;
let iceTowerSpeed = 0;
let iceTowerLane = 0; // -1, 0, 1
let iceTowerDucking = false;
let iceTowerCheckpoints = 0;
let iceTowerAvalanche = 100;
let iceTowerChandeliers = [];
let iceTowerObstacles = [];
let iceTowerGrapple = null;

// Initialize Ice Tower (call after stage 3 boss defeat)
function initIceTower() {
  iceTowerActive = true;
  iceTowerProgress = 0;
  iceTowerSpeed = 0.5;
  iceTowerLane = 0;
  iceTowerDucking = false;
  iceTowerCheckpoints = 0;
  iceTowerAvalanche = 100;
  iceTowerGrapple = null;

  // 6 XXL Chandeliers with grapple points
  iceTowerChandeliers = [];
  for (let i = 0; i < 6; i++) {
    iceTowerChandeliers.push({
      progress: 0.15 + i * 0.15,
      lane: (i % 3) - 1,
      active: true
    });
  }

  // 12 Stalactites
  iceTowerObstacles = [];
  for (let i = 0; i < 12; i++) {
    iceTowerObstacles.push({
      progress: 0.08 + i * 0.08,
      lane: Math.floor(Math.random() * 3) - 1,
      passed: false,
      destroyed: false
    });
  }

  startMusic('boss'); // Tense ice tower music
}

// Update Ice Tower (call in main loop)
function updateIceTower() {
  if (!iceTowerActive) return;

  // Accelerate
  iceTowerSpeed = Math.min(3, iceTowerSpeed + 0.6 * 0.016);
  iceTowerProgress += (iceTowerSpeed / 100) * 0.016;

  // Lane control
  if (key('ArrowLeft', 'KeyA')) iceTowerLane = Math.max(-1, iceTowerLane - 3 * 0.016);
  if (key('ArrowRight', 'KeyD')) iceTowerLane = Math.min(1, iceTowerLane + 3 * 0.016);

  // Duck
  iceTowerDucking = key('ArrowDown', 'KeyS');

  // Dash boost (KeyC)
  if (tap('KeyC')) {
    iceTowerSpeed += 1.5;
    score += 100;
    beep(660, 0.1, 'triangle');
  }

  // Whip grapple/attack
  if (tap('KeyJ', 'KeyX')) {
    const nearChandelier = iceTowerChandeliers.find(ch =>
      Math.abs(ch.progress - iceTowerProgress) < 0.05 &&
      Math.abs(ch.lane - iceTowerLane) < 0.4 &&
      ch.active
    );

    if (nearChandelier) {
      // Grapple
      iceTowerGrapple = { chandelier: nearChandelier, timer: 25 };
      iceTowerSpeed *= 0.3;
      score += 250;
      beep(440, 0.12, 'triangle');
    } else {
      // Attack obstacle
      const nearObstacle = iceTowerObstacles.find(obs =>
        Math.abs(obs.progress - iceTowerProgress) < 0.03 &&
        Math.abs(obs.lane - iceTowerLane) < 0.4 &&
        !obs.passed
      );

      if (nearObstacle) {
        nearObstacle.passed = true;
        nearObstacle.destroyed = true;
        score += 300;
        addParts(W / 2, H / 2, '#ffff40', 12, 4);
        beep(880, 0.08, 'square');
      }
    }
  }

  // Grapple release
  if (iceTowerGrapple) {
    iceTowerGrapple.timer--;
    if (iceTowerGrapple.timer <= 0) {
      iceTowerSpeed += 0.8;
      iceTowerGrapple = null;
    }
  }

  // Avalanche
  iceTowerAvalanche -= (1.8 - iceTowerSpeed * 0.4) * 0.016;

  // Obstacle collision
  iceTowerObstacles.forEach(obs => {
    if (obs.passed || obs.destroyed) return;

    if (Math.abs(obs.progress - iceTowerProgress) < 0.02) {
      const laneDist = Math.abs(obs.lane - iceTowerLane);
      if (laneDist < 0.4) {
        if (iceTowerDucking) {
          obs.passed = true;
          score += 200;
          addParts(W / 2, 300, '#40ff80', 8, 3);
        } else {
          obs.passed = true;
          iceTowerSpeed *= 0.6;
          iceTowerAvalanche -= 5;
          player.hp -= 1;
          player.inv = 90;
          addParts(W / 2, 300, '#ff4040', 10, 4);
          sHurt();
          shake = 6;
        }
      }
    }
  });

  // Checkpoints
  const currentCheckpoint = Math.floor(iceTowerProgress * 10);
  if (currentCheckpoint > iceTowerCheckpoints && currentCheckpoint <= 10) {
    iceTowerCheckpoints = currentCheckpoint;
    iceTowerAvalanche = Math.min(100, iceTowerAvalanche + 15);
    score += 500;
    player.hp = Math.min(16, player.hp + 1);
    addParts(W / 2, H / 2, '#40d0ff', 15, 5);
    beep(660, 0.15, 'triangle');
  }

  // Avalanche caught player
  if (iceTowerAvalanche < 10) {
    player.hp -= 2;
    player.inv = 90;
    iceTowerAvalanche = 30;
    iceTowerProgress = Math.max(0, iceTowerProgress - 0.1);
    shake = 12;
    sHurt();

    if (player.hp <= 0) killPlayer();
  }

  // Complete
  if (iceTowerProgress >= 1.0) {
    iceTowerActive = false;
    const cleanRun = iceTowerObstacles.every(o => o.passed || o.destroyed);
    score += 2000;
    score += iceTowerCheckpoints * 500;
    if (cleanRun) score += 3000;

    // Return to normal game or credits
    state = 'VICTORY';
    victoryT = 0;
    stopMusic();
    jingle(JVICT);
  }
}

// Draw Ice Tower
function drawIceTower() {
  if (!iceTowerActive) return;

  // Dark ice cavern background
  const grad = CX.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a1828');
  grad.addColorStop(1, '#1a1040');
  CX.fillStyle = grad;
  CX.fillRect(0, 0, W, H);

  // Buntglas windows (8-bit)
  const windowColors = ['#d03030', '#3040d0', '#d0a030', '#30d030', '#a030d0', '#d0d030', '#30d0d0', '#d050a0'];
  for (let i = 0; i < 8; i++) {
    const wp = (i / 8) + (iceTowerProgress * 0.5) % 1;
    const wy = H * 0.3 + Math.sin(wp * Math.PI * 2) * 80;
    const wx = 30 + (i % 2) * (W - 80);
    if (wy > -40 && wy < H + 40) {
      CX.globalAlpha = 0.4;
      rc(wx, wy, 20, 50, windowColors[i]);
      CX.globalAlpha = 1.0;
      CX.strokeStyle = '#506070';
      CX.lineWidth = 2;
      CX.strokeRect(wx, wy, 20, 50);
    }
  }

  // Tower walls
  CX.strokeStyle = '#405060';
  CX.lineWidth = 1;
  for (let x = 0; x < W; x += 40) {
    CX.beginPath();
    CX.moveTo(x, 0);
    CX.lineTo(x + Math.sin(iceTowerProgress * 3) * 10, H);
    CX.stroke();
  }

  // Chandeliers
  iceTowerChandeliers.forEach(ch => {
    const dist = Math.abs(ch.progress - iceTowerProgress);
    if (dist > 0.2) return;

    const cy = H / 2 - (ch.progress - iceTowerProgress) * 800;
    const cx = W / 2 + ch.lane * 200;

    if (cy > -50 && cy < H + 50) {
      rc(cx - 15, cy - 8, 30, 16, '#d0a050');
      CX.strokeStyle = '#908070';
      CX.lineWidth = 2;
      CX.beginPath();
      CX.moveTo(cx, cy - 8);
      CX.lineTo(cx, cy - 30);
      CX.stroke();

      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2;
        const crystalX = cx + Math.cos(angle) * 12;
        const crystalY = cy + Math.sin(angle) * 12;
        rc(crystalX - 3, crystalY - 3, 6, 6, iceTowerGrapple && iceTowerGrapple.chandelier === ch ? '#ffff80' : '#40c0ff');
      }

      if (dist < 0.05) {
        CX.strokeStyle = '#80d0ff';
        CX.lineWidth = 3;
        CX.strokeRect(cx - 18, cy - 11, 36, 22);
      }
    }
  });

  // Obstacles
  iceTowerObstacles.forEach(obs => {
    if (obs.destroyed) return;
    const dist = Math.abs(obs.progress - iceTowerProgress);
    if (dist > 0.15) return;

    const oy = H / 2 - (obs.progress - iceTowerProgress) * 800;
    const ox = W / 2 + obs.lane * 200;

    if (oy > -30 && oy < H + 30) {
      CX.fillStyle = obs.passed ? '#304050' : '#6090b0';
      CX.beginPath();
      CX.moveTo(ox, oy - 20);
      CX.lineTo(ox - 10, oy + 10);
      CX.lineTo(ox + 10, oy + 10);
      CX.closePath();
      CX.fill();

      rc(ox - 3, oy - 15, 2, 8, '#b0d0f0');
    }
  });

  // Player
  const playerX = W / 2 + iceTowerLane * 200;
  const playerY = H / 2;
  const playerHeight = iceTowerDucking ? 12 : 20;

  rc(playerX - 8, playerY - playerHeight / 2, 16, playerHeight, player.inv % 4 < 2 ? '#ff6060' : '#d08040');
  rc(playerX - 6, playerY - playerHeight / 2 + 2, 12, 8, '#f0c090');
  rc(playerX - 6, playerY - playerHeight / 2, 12, 3, '#804020');

  // Grapple line
  if (iceTowerGrapple) {
    const ch = iceTowerGrapple.chandelier;
    const targetY = H / 2 - (ch.progress - iceTowerProgress) * 800;
    const targetX = W / 2 + ch.lane * 200;
    CX.strokeStyle = '#ffff40';
    CX.lineWidth = 3;
    CX.beginPath();
    CX.moveTo(playerX, playerY);
    CX.lineTo(targetX, targetY);
    CX.stroke();
  }

  // Avalanche
  const avalancheY = playerY - iceTowerAvalanche * 3;
  if (avalancheY < H + 50) {
    for (let i = 0; i < 40; i++) {
      const px = Math.random() * W;
      const py = avalancheY + Math.random() * 60;
      const size = 2 + Math.random() * 4;
      rc(px, py, size, size, '#f0f8ff');
    }

    if (iceTowerAvalanche < 30) {
      CX.fillStyle = `rgba(255, 80, 80, ${0.3 + Math.sin(Date.now() * 0.01) * 0.2})`;
      CX.fillRect(0, 0, W, 30);
      CX.fillStyle = '#ff4040';
      CX.font = 'bold 16px monospace';
      CX.textAlign = 'center';
      CX.fillText('ACHTUNG! LAWINE!', W / 2, 20);
    }
  }

  // Speed lines
  CX.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  CX.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const lx = Math.random() * W;
    CX.beginPath();
    CX.moveTo(lx, 0);
    CX.lineTo(lx + 10, H);
    CX.stroke();
  }

  // HUD
  CX.fillStyle = '#ffffff';
  CX.font = '12px monospace';
  CX.textAlign = 'left';
  CX.fillText(`TIEFE: ${Math.floor(iceTowerProgress * 100)}%`, 10, 20);
  CX.fillText(`TEMPO: ${iceTowerSpeed.toFixed(1)}`, 10, 35);
  CX.fillText(`LAWINE: ${Math.floor(iceTowerAvalanche)}m`, 10, 50);
  CX.fillText(`CHECKPOINT: ${iceTowerCheckpoints}/10`, 10, 65);
}

// ============= INTEGRATION INSTRUCTIONS =============
// 1. Add ice tower variables after line 179
// 2. In killBoss() (around line 395), add:
//    if (stageNum === 3) {
//      setTimeout(() => initIceTower(), 2000);
//    }
// 3. In main loop (gameloop function), add:
//    if (iceTowerActive) {
//      updateIceTower();
//      drawIceTower();
//      return;
//    }
// 4. Or add dev trigger: if (tap('KeyI')) initIceTower();
