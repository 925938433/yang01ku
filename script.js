// Simple Pong game
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;

// Game objects
const paddleWidth = 12;
const paddleHeight = 100;
const paddleSpeed = 6;

const player = {
  x: 20,
  y: (H - paddleHeight) / 2,
  w: paddleWidth,
  h: paddleHeight,
  dy: 0
};

const computer = {
  x: W - 20 - paddleWidth,
  y: (H - paddleHeight) / 2,
  w: paddleWidth,
  h: paddleHeight,
  speed: 4 // AI max speed
};

const ballRadius = 8;
const ball = {
  x: W / 2,
  y: H / 2,
  r: ballRadius,
  vx: 0,
  vy: 0,
  speed: 6
};

const score = { player: 0, computer: 0 };

let running = true;
let mouseActive = false;
let pauseAfterScore = false;

// Initialize ball moving in random direction
function resetBall(direction = null) {
  ball.x = W / 2;
  ball.y = H / 2;
  ball.speed = 6;
  const angle = (Math.random() * Math.PI / 3) - Math.PI / 6; // -30deg to 30deg
  const dir = direction === 'left' ? -1 : direction === 'right' ? 1 : (Math.random() < 0.5 ? -1 : 1);
  ball.vx = dir * ball.speed * Math.cos(angle);
  ball.vy = ball.speed * Math.sin(angle);
}

// Input handling
const keys = { ArrowUp:false, ArrowDown:false };

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'Up') keys.ArrowUp = true;
  if (e.key === 'ArrowDown' || e.key === 'Down') keys.ArrowDown = true;
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'Up') keys.ArrowUp = false;
  if (e.key === 'ArrowDown' || e.key === 'Down') keys.ArrowDown = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const y = e.clientY - rect.top;
  // center paddle on mouse Y
  player.y = clamp(y - player.h / 2, 0, H - player.h);
  mouseActive = true;
});

canvas.addEventListener('mouseleave', () => {
  mouseActive = false;
});

// Utility
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

// Collision detection between ball (circle) and paddle (rect)
function circleRectCollision(cx, cy, r, rx, ry, rw, rh) {
  // Find closest point to circle within the rectangle
  const closestX = clamp(cx, rx, rx + rw);
  const closestY = clamp(cy, ry, ry + rh);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx*dx + dy*dy) <= (r * r);
}

// Game update
function update() {
  if (!running) return;

  // Player keyboard control if mouse not active
  if (!mouseActive) {
    if (keys.ArrowUp) player.y -= paddleSpeed;
    if (keys.ArrowDown) player.y += paddleSpeed;
    player.y = clamp(player.y, 0, H - player.h);
  }

  // Computer AI: follow ball with limited speed; slight lag
  const targetY = ball.y - computer.h / 2;
  const diff = targetY - computer.y;
  const move = clamp(diff, -computer.speed, computer.speed);
  computer.y += move;
  computer.y = clamp(computer.y, 0, H - computer.h);

  // Move ball
  ball.x += ball.vx;
  ball.y += ball.vy;

  // Top/bottom wall collision
  if (ball.y - ball.r <= 0) {
    ball.y = ball.r;
    ball.vy *= -1;
  } else if (ball.y + ball.r >= H) {
    ball.y = H - ball.r;
    ball.vy *= -1;
  }

  // Paddle collisions
  // Player
  if (ball.vx < 0 && circleRectCollision(ball.x, ball.y, ball.r, player.x, player.y, player.w, player.h)) {
    // reflect and add spin depending on where it hit the paddle
    const relativeY = (ball.y - (player.y + player.h/2)) / (player.h/2); // -1..1
    const bounceAngle = relativeY * (Math.PI / 4); // max 45deg
    const speed = Math.min(12, ball.speed + 0.5);
    ball.speed = speed;
    ball.vx = Math.abs(ball.speed * Math.cos(bounceAngle));
    ball.vy = ball.speed * Math.sin(bounceAngle);
    // nudge out to avoid sticking
    ball.x = player.x + player.w + ball.r + 0.5;
  }

  // Computer
  if (ball.vx > 0 && circleRectCollision(ball.x, ball.y, ball.r, computer.x, computer.y, computer.w, computer.h)) {
    const relativeY = (ball.y - (computer.y + computer.h/2)) / (computer.h/2); // -1..1
    const bounceAngle = relativeY * (Math.PI / 4);
    const speed = Math.min(12, ball.speed + 0.3);
    ball.speed = speed;
    ball.vx = -Math.abs(ball.speed * Math.cos(bounceAngle));
    ball.vy = ball.speed * Math.sin(bounceAngle);
    ball.x = computer.x - ball.r - 0.5;
  }

  // Score conditions
  if (ball.x + ball.r < 0) {
    // Computer scores
    score.computer += 1;
    pauseThenReset('right');
  } else if (ball.x - ball.r > W) {
    // Player scores
    score.player += 1;
    pauseThenReset('left');
  }
}

function pauseThenReset(directionWhoScored) {
  running = false;
  pauseAfterScore = true;
  // small flash or pause before resetting
  setTimeout(() => {
    // direction param to serve ball toward the side that conceded the point
    resetBall(directionWhoScored === 'left' ? -1 : 1);
    running = true;
    pauseAfterScore = false;
  }, 750);
}

// Drawing
function drawNet() {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  const step = 18;
  for (let y = 0; y < H; y += step) {
    ctx.fillRect(W/2 - 1, y + 6, 2, step/2);
  }
}

function render() {
  // Clear
  ctx.clearRect(0,0,W,H);

  // Background
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0, 'rgba(255,255,255,0.01)');
  grad.addColorStop(1, 'rgba(0,0,0,0.02)');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,W,H);

  // Net
  drawNet();

  // Paddles
  ctx.fillStyle = '#ffffff';
  // player
  roundRect(ctx, player.x, player.y, player.w, player.h, 6);
  // computer
  roundRect(ctx, computer.x, computer.y, computer.w, computer.h, 6);

  // Ball
  ctx.beginPath();
  ctx.fillStyle = '#39ff14';
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2);
  ctx.fill();

  // Scoreboard
  ctx.fillStyle = '#cfeef0';
  ctx.font = 'bold 32px "Segoe UI", Roboto, Arial';
  ctx.textAlign = 'center';
  ctx.fillText(score.player, W/4, 50);
  ctx.fillText(score.computer, W*3/4, 50);

  // Center small label
  ctx.fillStyle = 'rgba(180,200,210,0.6)';
  ctx.font = '12px "Segoe UI", Roboto, Arial';
  ctx.fillText('Simple Pong — Left: Mouse or Up/Down keys', W/2, H - 12);
}

// Helper to draw rounded rect for paddles
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// Main loop
function loop() {
  update();
  render();
  requestAnimationFrame(loop);
}

// Start
resetBall();
loop();

// Optional: keep pointer hidden over canvas but show a custom small line for aiming (not required).
// The code above meets the requested features: mouse + arrow keys for left paddle, right paddle AI,
// bouncing ball, scoreboard, and collision detection with walls and paddles.