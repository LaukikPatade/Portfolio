// ===== STARFIELD ENGINE =====
const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');

let width, height;
let stars = [];
let shootingStars = [];
let mouseX = 0, mouseY = 0;

const STAR_COUNT = 500;
const SHOOTING_STAR_INTERVAL = 3000;

// Warp state
let warpActive = false;
let warpProgress = 0;
let warpStartTime = 0;
const WARP_DURATION = 900;
let warpCallback = null;

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

function createStar() {
    const cx = width / 2;
    const cy = height / 2;
    const x = Math.random() * width;
    const y = Math.random() * height;
    const dx = x - cx;
    const dy = y - cy;
    return {
        x, y,
        z: Math.random() * 3 + 0.5,
        size: Math.random() * 1.5 + 0.3,
        opacity: Math.random() * 0.6 + 0.2,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinklePhase: Math.random() * Math.PI * 2,
        angle: Math.atan2(dy, dx),
        dist: Math.sqrt(dx * dx + dy * dy)
    };
}

function initStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
        stars.push(createStar());
    }
}

function triggerWarp(callback) {
    warpActive = true;
    warpProgress = 0;
    warpStartTime = performance.now();
    warpCallback = callback;
    const flashEl = document.getElementById('warp-flash');
    if (flashEl) flashEl.classList.remove('flash');
}

function createShootingStar() {
    const side = Math.random();
    let x, y, angle;

    if (side < 0.5) {
        x = Math.random() * width;
        y = -10;
        angle = Math.PI / 4 + Math.random() * (Math.PI / 4);
    } else {
        x = width + 10;
        y = Math.random() * height * 0.5;
        angle = Math.PI * 0.6 + Math.random() * (Math.PI / 6);
    }

    return {
        x, y, angle,
        speed: Math.random() * 8 + 12,
        length: Math.random() * 80 + 60,
        opacity: 1,
        life: 1,
        decay: Math.random() * 0.015 + 0.01
    };
}

function drawStars(time) {
    const cx = width / 2;
    const cy = height / 2;

    for (const star of stars) {
        star.twinklePhase += star.twinkleSpeed;
        const twinkle = Math.sin(star.twinklePhase) * 0.3 + 0.7;
        const alpha = star.opacity * twinkle;

        const mx = (mouseX / width - 0.5) * star.z * 10;
        const my = (mouseY / height - 0.5) * star.z * 10;
        const sx = star.x + mx;
        const sy = star.y + my;

        if (warpActive) {
            const ease = warpProgress * warpProgress;
            const streakLen = ease * (80 + star.z * 60);
            const angle = Math.atan2(sy - cy, sx - cx);
            const speed = ease * (2 + star.z * 3);

            star.x += Math.cos(star.angle) * speed;
            star.y += Math.sin(star.angle) * speed;

            if (star.x < -50 || star.x > width + 50 || star.y < -50 || star.y > height + 50) {
                star.x = cx + (Math.random() - 0.5) * 100;
                star.y = cy + (Math.random() - 0.5) * 100;
                star.angle = Math.atan2(star.y - cy, star.x - cx);
            }

            const tailX = sx - Math.cos(angle) * streakLen;
            const tailY = sy - Math.sin(angle) * streakLen;

            const brightness = Math.min(1, alpha + ease * 0.6);
            const grad = ctx.createLinearGradient(sx, sy, tailX, tailY);
            grad.addColorStop(0, `rgba(220, 230, 255, ${brightness})`);
            grad.addColorStop(0.4, `rgba(180, 200, 240, ${brightness * 0.5})`);
            grad.addColorStop(1, `rgba(140, 160, 200, 0)`);

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(tailX, tailY);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1 + ease * 1.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(sx, sy, star.size * (1 + ease), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(230, 240, 255, ${brightness})`;
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
            ctx.fill();

            if (star.size > 1.2) {
                ctx.beginPath();
                ctx.arc(sx, sy, star.size * 3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(200, 210, 230, ${alpha * 0.06})`;
                ctx.fill();
            }
        }
    }
}

function drawShootingStars() {
    if (warpActive) return;

    for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];

        s.x += Math.cos(s.angle) * s.speed;
        s.y += Math.sin(s.angle) * s.speed;
        s.life -= s.decay;
        s.opacity = s.life;

        if (s.life <= 0 || s.x < -100 || s.x > width + 100 || s.y > height + 100) {
            shootingStars.splice(i, 1);
            continue;
        }

        const tailX = s.x - Math.cos(s.angle) * s.length;
        const tailY = s.y - Math.sin(s.angle) * s.length;

        const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${s.opacity})`);
        grad.addColorStop(0.3, `rgba(180, 190, 210, ${s.opacity * 0.6})`);
        grad.addColorStop(1, `rgba(120, 120, 140, 0)`);

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x, s.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${s.opacity})`;
        ctx.fill();
    }
}

function drawWarpGlow() {
    if (!warpActive) return;
    const cx = width / 2;
    const cy = height / 2;
    const ease = warpProgress * warpProgress;
    const radius = Math.max(width, height) * 0.6 * ease;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `rgba(200, 220, 255, ${ease * 0.15})`);
    grad.addColorStop(0.5, `rgba(160, 180, 220, ${ease * 0.05})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
}

function animate(time) {
    ctx.clearRect(0, 0, width, height);

    if (warpActive) {
        warpProgress = Math.min(1, (performance.now() - warpStartTime) / WARP_DURATION);

        if (warpProgress >= 1) {
            warpActive = false;
            warpProgress = 0;
            const flashEl = document.getElementById('warp-flash');
            if (flashEl) {
                flashEl.classList.add('flash');
            }
            initStars();
            if (warpCallback) {
                warpCallback();
                warpCallback = null;
            }
        }
    }

    drawStars(time);
    drawShootingStars();
    drawWarpGlow();
    requestAnimationFrame(animate);
}

resize();
initStars();
requestAnimationFrame(animate);

window.addEventListener('resize', () => {
    resize();
    initStars();
});

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

setInterval(() => {
    if (shootingStars.length < 3) {
        shootingStars.push(createShootingStar());
    }
}, SHOOTING_STAR_INTERVAL);

// ===== COCKPIT LOGIC =====
document.addEventListener('DOMContentLoaded', () => {

    // --- Gauge fill animation ---
    document.querySelectorAll('.gauge-fill').forEach(g => {
        const level = g.dataset.level || 50;
        setTimeout(() => { g.style.width = level + '%'; }, 400);
    });

    // --- Intro typing sequence ---
    const introEl = document.getElementById('intro-text');
    const navBtns = document.getElementById('nav-buttons');

    const lines = [
        'Hello traveller, welcome aboard the LP Cruiser',
        '— a vessel designed and built by yours truly.',
        '',
        "I'm Laukik Patade. CS grad student at UMass Amherst,",
        'former Research Assistant at IIT Bombay, and an engineer',
        'who lives at the intersection of ML, distributed systems,',
        'and complex problem-solving.',
        '',
        "I've shipped products at JP Morgan Chase, built scrappy",
        'startup tools, and I\'m now pivoting deeper into machine learning.',
        '',
        '...and as you can clearly see, I\'m a space geek.',
        '',
        'Now — where would you like to go?'
    ];

    let lineIdx = 0;
    let charIdx = 0;
    let fullText = '';
    const cursor = document.createElement('span');
    cursor.className = 'cursor';

    function typeIntro() {
        if (lineIdx >= lines.length) {
            introEl.textContent = fullText;
            introEl.appendChild(cursor);
            setTimeout(() => {
                navBtns.classList.add('visible');
                cursor.remove();
            }, 600);
            return;
        }

        const line = lines[lineIdx];

        if (line === '') {
            fullText += '\n';
            lineIdx++;
            introEl.textContent = fullText;
            introEl.appendChild(cursor);
            setTimeout(typeIntro, 200);
            return;
        }

        if (charIdx < line.length) {
            fullText += line.charAt(charIdx);
            charIdx++;
            introEl.textContent = fullText;
            introEl.appendChild(cursor);
            setTimeout(typeIntro, 22);
        } else {
            fullText += '\n';
            charIdx = 0;
            lineIdx++;
            introEl.textContent = fullText;
            introEl.appendChild(cursor);
            setTimeout(typeIntro, 80);
        }
    }

    setTimeout(typeIntro, 800);

    // --- Screen navigation ---
    const screens = {
        intro: document.getElementById('intro-screen'),
        projects: document.getElementById('projects-screen'),
        experience: document.getElementById('experience-screen'),
        contact: document.getElementById('contact-screen')
    };

    function showScreen(name) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        if (screens[name]) {
            screens[name].classList.add('active');
        }
    }

    function warpToScreen(name) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        triggerWarp(() => {
            showScreen(name);
        });
    }

    document.querySelectorAll('.cockpit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            warpToScreen(target);
        });
    });

    document.querySelectorAll('.back-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            warpToScreen('intro');
        });
    });

    // --- Dashboard animations ---
    const speedEl = document.getElementById('dash-speed');
    const coordEl = document.getElementById('dash-coord');

    function animateDash() {
        const t = Date.now() * 0.001;

        if (speedEl) {
            let spd;
            if (warpActive) {
                const ease = warpProgress * warpProgress;
                spd = (0.85 + ease * 98.15).toFixed(1);
            } else {
                spd = (0.85 + Math.sin(t * 0.7) * 0.03).toFixed(2);
            }
            speedEl.textContent = spd + 'c';
        }

        if (coordEl) {
            const lat = (42.3770 + Math.sin(t * 0.3) * 0.0001).toFixed(4);
            const lon = (72.5199 + Math.cos(t * 0.2) * 0.0001).toFixed(4);
            coordEl.textContent = lat + ' N, ' + lon + ' W';
        }

        requestAnimationFrame(animateDash);
    }
    animateDash();
});
