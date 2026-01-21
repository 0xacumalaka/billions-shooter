/* =================================================
   BILLIONS SHOOTER — FINAL (NO ASSETS FOLDER)
================================================= */

const WIDTH = 360;
const HEIGHT = 640;

/* CANVAS */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

/* UI */
const menuScreen = document.getElementById("menu-screen");
const gameOverScreen = document.getElementById("gameover-screen");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const finalScoreText = document.getElementById("finalScore");

let gameState = "menu";

/* ASSETS (ROOT) */
const bgImg = new Image();
bgImg.src = "bg-game.png";

const playerImg = new Image();
playerImg.src = "player.png";

const alienImg = new Image();
alienImg.src = "alien.png";

const itemImg = new Image();
itemImg.src = "item.png";

/* SCROLLING BG */
let bgY1 = 0;
let bgY2 = -HEIGHT;
let BG_SCROLL_SPEED = 1.2;
setInterval(() => {
  if (gameState === "playing" && !isGameOver) {
    BG_SCROLL_SPEED += 0.3;
  }
}, 20000);

/* GAME STATE */
let score = 0;
let escapedAliens = 0;
const MAX_ESCAPED_ALIENS = 30;
let isGameOver = false;

/* PLAYER */
const player = {
  x: WIDTH / 2 - 25,
  y: HEIGHT - 90,
  width: 50,
  height: 50,
  vx: 0
};

const PLAYER_MAX_SPEED = 3.5;
const PLAYER_ACCEL = 0.25;
const PLAYER_FRICTION = 0.85;

/* INPUT */
let moveLeft = false;
let moveRight = false;

document.addEventListener("keydown", e => {
  if (["ArrowLeft","a","A"].includes(e.key)) moveLeft = true;
  if (["ArrowRight","d","D"].includes(e.key)) moveRight = true;
});
document.addEventListener("keyup", e => {
  moveLeft = moveRight = false;
});

canvas.addEventListener("touchstart", e => {
  const x = e.touches[0].clientX - canvas.getBoundingClientRect().left;
  moveLeft = x < WIDTH / 2;
  moveRight = !moveLeft;
});
canvas.addEventListener("touchend", () => {
  moveLeft = moveRight = false;
});

/* BACKGROUND */
function drawBackground() {
  ctx.drawImage(bgImg, 0, bgY1, WIDTH, HEIGHT);
  ctx.drawImage(bgImg, 0, bgY2, WIDTH, HEIGHT);

  bgY1 += BG_SCROLL_SPEED;
  bgY2 += BG_SCROLL_SPEED;

  if (bgY1 >= HEIGHT) bgY1 = bgY2 - HEIGHT;
  if (bgY2 >= HEIGHT) bgY2 = bgY1 - HEIGHT;
}

/* PLAYER */
function movePlayer() {
  if (moveLeft) player.vx -= PLAYER_ACCEL;
  else if (moveRight) player.vx += PLAYER_ACCEL;
  else player.vx *= PLAYER_FRICTION;

  player.vx = Math.max(-PLAYER_MAX_SPEED, Math.min(PLAYER_MAX_SPEED, player.vx));
  player.x += player.vx;
  player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));
}

function drawPlayer() {
  ctx.drawImage(playerImg, player.x, player.y, player.width, player.height);
}

/* SHOOT SYSTEM + BUFF */
let bullets = [];
let shootTimer = null;

const BULLET_SPEED = 8;
const BASE_SHOOT_INTERVAL = 300;
const BUFF_MULTIPLIER = 0.5;
const STACK_DECAY = 0.1;
const BUFF_DURATION = 10000;
const MIN_INTERVAL_LIMIT = 90;

let SHOOT_INTERVAL = BASE_SHOOT_INTERVAL;
let buffStack = 0;
let buffTimeout = null;

function startAutoShoot() {
  clearInterval(shootTimer);
  shootTimer = setInterval(() => {
    if (gameState === "playing" && !isGameOver) {
      bullets.push({
        x: player.x + player.width / 2 - 2,
        y: player.y,
        speed: BULLET_SPEED
      });
    }
  }, SHOOT_INTERVAL);
}

function applyStackSpeed() {
  const m = Math.max(
    MIN_INTERVAL_LIMIT / BASE_SHOOT_INTERVAL,
    1 - buffStack * STACK_DECAY
  );
  SHOOT_INTERVAL = BASE_SHOOT_INTERVAL * m;
  startAutoShoot();
}

function activateAttackSpeedBuff() {
  buffStack++;
  clearTimeout(buffTimeout);

  SHOOT_INTERVAL = BASE_SHOOT_INTERVAL * BUFF_MULTIPLIER;
  startAutoShoot();

  buffTimeout = setTimeout(() => {
    applyStackSpeed();
  }, BUFF_DURATION);
}

/* BULLETS */
function drawBullets() {
  ctx.fillStyle = "#fff";
  bullets.forEach(b => {
    b.y -= b.speed;
    ctx.fillRect(b.x, b.y, 4, 12);
  });
  bullets = bullets.filter(b => b.y > -20);
}

/* ALIENS */
let aliens = [];
let spawnCount = 1;

setInterval(() => {
  if (gameState !== "playing" || isGameOver) return;
  for (let i = 0; i < spawnCount; i++) {
    aliens.push({
      x: Math.random() * (WIDTH - 40),
      y: -40 - i * 60,
      width: 40,
      height: 40,
      speed: 2
    });
  }
}, 1000);

setInterval(() => {
  if (gameState === "playing" && !isGameOver) spawnCount++;
}, 20000);

function drawAliens() {
  aliens.forEach(a => {
    a.y += a.speed;
    ctx.drawImage(alienImg, a.x, a.y, a.width, a.height);
  });

  aliens = aliens.filter(a => {
    if (a.y > HEIGHT) {
      escapedAliens++;
      if (escapedAliens >= MAX_ESCAPED_ALIENS) isGameOver = true;
      return false;
    }
    return true;
  });
}

/* SPECIAL ITEM */
let items = [];
setInterval(() => {
  if (gameState === "playing" && !isGameOver) {
    items.push({
      x: Math.random() * (WIDTH - 40),
      y: -40,
      width: 40,
      height: 40,
      speed: 2
    });
  }
}, 15000);

function drawItems() {
  items.forEach(i => {
    i.y += i.speed;
    ctx.drawImage(itemImg, i.x, i.y, i.width, i.height);
  });
  items = items.filter(i => i.y < HEIGHT + 50);
}

/* COLLISION */
function hit(b, o) {
  return (
    b.x < o.x + o.width &&
    b.x + 4 > o.x &&
    b.y < o.y + o.height &&
    b.y + 12 > o.y
  );
}

function checkCollision() {
  bullets.forEach((b, bi) => {
    aliens.forEach((a, ai) => {
      if (hit(b, a)) {
        bullets.splice(bi, 1);
        aliens.splice(ai, 1);
        score += 10;
      }
    });

    items.forEach((i, ii) => {
      if (hit(b, i)) {
        bullets.splice(bi, 1);
        items.splice(ii, 1);
        activateAttackSpeedBuff();
      }
    });
  });
}

/* UI */
function drawUI() {
  ctx.fillStyle = "#fff";
  ctx.font = "16px Arial";
  ctx.fillText(`Score: ${score}`, 10, 20);
  ctx.fillText(`Escaped: ${escapedAliens}/${MAX_ESCAPED_ALIENS}`, 10, 40);
  ctx.fillText(`Stacks: ${buffStack}`, 10, 60);
}

/* LOOP */
function gameLoop() {
  if (gameState === "playing") {
    drawBackground();
    movePlayer();
    drawPlayer();
    drawBullets();
    drawAliens();
    drawItems();
    checkCollision();
    drawUI();

    if (isGameOver) {
      gameState = "gameover";
      finalScoreText.textContent = `Your Score: ${score}`;
      gameOverScreen.classList.remove("hidden");
      gameOverScreen.classList.add("show");
    }
  }
  requestAnimationFrame(gameLoop);
}

/* BUTTONS */
startBtn.onclick = () => {
  menuScreen.classList.add("hidden");
  gameState = "playing";
  startAutoShoot();
};

restartBtn.onclick = () => location.reload();

/* START */
gameLoop();
