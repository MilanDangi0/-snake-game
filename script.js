
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const message = document.getElementById("message");

const grid = 25;
const cells = canvas.width / grid;

let snake, food, direction, nextDirection;
let score = 0;
let best = Number(localStorage.getItem("snakeBest")) || 0;

let state = "ready";
let lastTime = 0;
let accumulator = 0;
let stepTime = 115;
let deathTime = 0;
let animationId;

bestText.textContent = best;

function resetGame() {
    snake = [
        {x: 8, y: 10},
        {x: 7, y: 10},
        {x: 6, y: 10}
    ];

    direction = {x: 1, y: 0};
    nextDirection = {x: 1, y: 0};

    score = 0;
    accumulator = 0;

    scoreText.textContent = score;
    createFood();
}

function createFood() {
    do {
        food = {
            x: Math.floor(Math.random() * cells),
            y: Math.floor(Math.random() * cells)
        };
    } while (
        snake.some(part =>
            part.x === food.x && part.y === food.y
        )
    );
}

function setDirection(x, y) {
    if (x === -direction.x && y === -direction.y) return;

    nextDirection = {x, y};
}

document.addEventListener("keydown", function(e) {
    const keys = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        d: [1, 0]
    };

    if (keys[e.key]) {
        e.preventDefault();
        setDirection(...keys[e.key]);
    }
});

function update() {
    direction = nextDirection;

    let head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    let eating = head.x === food.x && head.y === food.y;

    let body = eating ? snake : snake.slice(0, -1);

    if (
        head.x < 0 || head.x >= cells ||
        head.y < 0 || head.y >= cells ||
        body.some(p => p.x === head.x && p.y === head.y)
    ) {
        gameOver();
        return;
    }

    snake.unshift(head);

    if (eating) {
        score += 10;
        scoreText.textContent = score;

        if (score > best) {
            best = score;
            localStorage.setItem("snakeBest", best);
            bestText.textContent = best;
        }

        createFood();
    } else {
        snake.pop();
    }
}

function drawGrid() {
    ctx.strokeStyle = "#263d32";

    for (let i = 0; i <= cells; i++) {
        ctx.beginPath();
        ctx.moveTo(i * grid, 0);
        ctx.lineTo(i * grid, canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * grid);
        ctx.lineTo(canvas.width, i * grid);
        ctx.stroke();
    }
}

function drawFood(time) {
    // Floating animation
    let floatY = Math.sin(time / 180) * 4;

    let x = food.x * grid + grid / 2;
    let y = food.y * grid + grid / 2 + floatY;

    ctx.shadowBlur = 18;
    ctx.shadowColor = "#ff4757";
    ctx.fillStyle = "#ff4757";

    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
}

function drawSnake(alpha) {
    snake.forEach((part, i) => {
        let x = part.x * grid;
        let y = part.y * grid;

        // Smooth visual movement
        if (i === 0 && state === "playing") {
            x -= direction.x * grid * (1 - alpha);
            y -= direction.y * grid * (1 - alpha);
        } else if (i > 0 && state === "playing") {
            const previous = snake[i - 1];

            let dx = previous.x - part.x;
            let dy = previous.y - part.y;

            if (Math.abs(dx) > cells / 2) dx = 0;
            if (Math.abs(dy) > cells / 2) dy = 0;

            x += dx * grid * alpha;
            y += dy * grid * alpha;
        }

        ctx.fillStyle = i === 0 ? "#7CFC00" : "#43c95a";
        ctx.shadowColor = "#7CFC00";
        ctx.shadowBlur = i === 0 ? 12 : 4;

        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, grid - 4, grid - 4, 7);
        ctx.fill();

        ctx.shadowBlur = 0;
    });

    drawSnakeFace(alpha);
}

function drawSnakeFace(alpha) {
    const head = snake[0];

    let x = (head.x + 0.5) * grid;
    let y = (head.y + 0.5) * grid;

    if (state === "playing") {
        x -= direction.x * grid * (1 - alpha);
        y -= direction.y * grid * (1 - alpha);
    }

    let mouthOpen = isFoodNear() ? 0.5 : 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(direction.y, direction.x));

    // Eyes
    ctx.fillStyle = "#102010";
    ctx.beginPath();
    ctx.arc(4, -6, 2, 0, Math.PI * 2);
    ctx.arc(4, 6, 2, 0, Math.PI * 2);
    ctx.fill();

    // Animated mouth
    ctx.strokeStyle = "#102010";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(12, mouthOpen * 10);
    ctx.stroke();

    ctx.restore();
}

function isFoodNear() {
    let dx = food.x - snake[0].x;
    let dy = food.y - snake[0].y;

    return Math.sqrt(dx * dx + dy * dy) <= 4;
}

function draw(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawGrid();
    drawFood(time);

    const alpha = Math.min(accumulator / stepTime, 1);
    drawSnake(alpha);
}

function gameOver() {
    state = "dead";
    deathTime = performance.now();
    message.textContent = "GAME OVER!";
    message.style.color = "#ff4757";
}

function loop(time) {
    if (state !== "playing" && state !== "dead") return;

    if (!lastTime) lastTime = time;

    let delta = Math.min(time - lastTime, 50);
    lastTime = time;

    if (state === "playing") {
        accumulator += delta;

        while (accumulator >= stepTime && state === "playing") {
            accumulator -= stepTime;
            update();
        }

        draw(time);
    } else {
        // Death animation: fade and shrink the snake
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawGrid();
        drawFood(time);

        let progress = Math.min((time - deathTime) / 650, 1);

        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(1 - progress * 0.35, 1 - progress * 0.35);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);
        drawSnake(1);
        ctx.restore();

        if (progress >= 1) {
            ctx.fillStyle = "#ff4757";
            ctx.font = "bold 42px Arial";
            ctx.textAlign = "center";
            ctx.fillText("GAME OVER!", 250, 250);
            ctx.font = "16px Arial";
            ctx.fillStyle = "white";
            ctx.fillText("Press Restart to play again", 250, 285);
            return;
        }
    }

    animationId = requestAnimationFrame(loop);
}

function startGame() {
    cancelAnimationFrame(animationId);
    resetGame();

    state = "playing";
    lastTime = 0;
    message.textContent = "";

    animationId = requestAnimationFrame(loop);
}

function pauseGame() {
    if (state === "playing") {
        state = "paused";
        message.textContent = "PAUSED";
        cancelAnimationFrame(animationId);
    } else if (state === "paused") {
        state = "playing";
        message.textContent = "";
        lastTime = 0;
        animationId = requestAnimationFrame(loop);
    }
}

document.getElementById("startBtn").onclick = startGame;
document.getElementById("restartBtn").onclick = startGame;
document.getElementById("pauseBtn").onclick = pauseGame;

resetGame();
draw(0);
