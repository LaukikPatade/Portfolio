// Mobile Navigation Toggle
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

if (hamburger) {
    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });
}

// Close menu when a link is clicked
const navLinks = document.querySelectorAll('.nav-link');
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href !== '#' && document.querySelector(href)) {
            e.preventDefault();
            document.querySelector(href).scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Scroll indicator interaction
const scrollIndicator = document.querySelector('.scroll-indicator');
if (scrollIndicator) {
    scrollIndicator.addEventListener('click', () => {
        document.querySelector('#about').scrollIntoView({ behavior: 'smooth' });
    });
}

// Hide scroll indicator on scroll
window.addEventListener('scroll', () => {
    if (scrollIndicator && window.scrollY > 100) {
        scrollIndicator.style.opacity = '0';
        scrollIndicator.style.pointerEvents = 'none';
    } else if (scrollIndicator) {
        scrollIndicator.style.opacity = '1';
        scrollIndicator.style.pointerEvents = 'auto';
    }
});

// Interactive Grid Cloth Warp Effect
let mouseX = 0;
let mouseY = 0;
let targetMouseX = 0;
let targetMouseY = 0;
let isMouseActive = false;

// Cloth-like warp function - simulates grid being pulled down by cursor
function calculateClothWarp(cursorX, cursorY, gridX, gridY, gridSize = 50) {
    // Calculate distance from cursor to this grid point
    const dx = gridX - cursorX;
    const dy = gridY - cursorY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Warp radius - how far the effect extends
    const warpRadius = 300;
    
    if (distance > warpRadius) {
        return { offsetX: 0, offsetY: 0 };
    }
    
    // Cloth physics: the closer to cursor, the more it dips
    // Use inverse square law for natural cloth-like behavior
    const normalizedDist = distance / warpRadius;
    const dipStrength = Math.pow(1 - normalizedDist, 2); // Quadratic falloff for cloth-like feel
    
    // Maximum dip amount (how deep the cloth goes)
    const maxDip = 40;
        
    // Calculate direction vector from grid point to cursor
    const angle = Math.atan2(dy, dx);
    
    // The grid is pulled TOWARD the cursor (like cloth being pulled down)
    const offsetX = Math.cos(angle) * maxDip * dipStrength;
    const offsetY = Math.sin(angle) * maxDip * dipStrength;
    
    return { offsetX, offsetY };
}

// Smooth animation using requestAnimationFrame
function animateGrid() {
    // Ease towards target position
    mouseX += (targetMouseX - mouseX) * 0.2;
    mouseY += (targetMouseY - mouseY) * 0.2;
    
    if (isMouseActive && mouseX > 0 && mouseY > 0) {
        // Calculate warp for the entire viewport
        // We'll apply different offsets to different parts of the grid
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Calculate warp at different points to create the cloth effect
        // Top-left corner
        const topLeft = calculateClothWarp(mouseX, mouseY, 0, 0);
        // Top-right corner
        const topRight = calculateClothWarp(mouseX, mouseY, viewportWidth, 0);
        // Bottom-left corner
        const bottomLeft = calculateClothWarp(mouseX, mouseY, 0, viewportHeight);
        // Bottom-right corner
        const bottomRight = calculateClothWarp(mouseX, mouseY, viewportWidth, viewportHeight);
        
        // Average the warps to create smooth cloth-like deformation
        const avgOffsetX = (topLeft.offsetX + topRight.offsetX + bottomLeft.offsetX + bottomRight.offsetX) / 4;
        const avgOffsetY = (topLeft.offsetY + topRight.offsetY + bottomLeft.offsetY + bottomRight.offsetY) / 4;
        
        // Apply stronger warp closer to cursor
        const distFromCursor = Math.sqrt(
            Math.pow(viewportWidth / 2 - mouseX, 2) + 
            Math.pow(viewportHeight / 2 - mouseY, 2)
        );
        const maxDist = Math.sqrt(viewportWidth * viewportWidth + viewportHeight * viewportHeight) / 2;
        const cursorInfluence = 1 - (distFromCursor / maxDist);
        
        // Calculate final offsets with cursor influence
        const finalOffsetX = avgOffsetX * (1 + cursorInfluence * 0.5);
        const finalOffsetY = avgOffsetY * (1 + cursorInfluence * 0.5);
        
        // Apply warp to grid layers (different speeds for depth)
        const layer1OffsetX = finalOffsetX * 1.3;
        const layer1OffsetY = finalOffsetY * 1.3;
        const layer2OffsetX = finalOffsetX * 0.9;
        const layer2OffsetY = finalOffsetY * 0.9;
        
        document.body.style.backgroundPosition = 
            `${layer1OffsetX}px ${layer1OffsetY}px, ${layer2OffsetX}px ${layer2OffsetY}px, 0 0`;
        
        // Keep grid background without glow effect
        document.body.style.background = `
            linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            var(--bg-dark)
        `;
        document.body.style.backgroundSize = `50px 50px, 50px 50px, 100% 100%`;
    } else {
        // Smoothly return to normal
        mouseX += (window.innerWidth / 2 - mouseX) * 0.1;
        mouseY += (window.innerHeight / 2 - mouseY) * 0.1;
        document.body.style.backgroundPosition = `0 0, 0 0, 0 0`;
        document.body.style.background = `
            linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            var(--bg-dark)
        `;
        document.body.style.backgroundSize = `50px 50px, 50px 50px, 100% 100%`;
    }
    
    requestAnimationFrame(animateGrid);
}

// Start animation loop
animateGrid();

document.addEventListener('mousemove', (e) => {
    targetMouseX = e.clientX;
    targetMouseY = e.clientY;
    isMouseActive = true;
    });
    
    // Reset on mouse leave
document.addEventListener('mouseleave', () => {
    isMouseActive = false;
    });

// Intersection Observer for fade-in animations with stagger
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

// Observe cards and add animations
document.querySelectorAll('.service-card, .project-card').forEach((card, index) => {
    card.classList.add('animate-on-scroll', `stagger-${(index % 6) + 1}`);
    observer.observe(card);
});

// Animate section headers on scroll
const sectionHeaders = document.querySelectorAll('.section-header');
const headerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            headerObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.3 });

sectionHeaders.forEach(header => {
    header.style.opacity = '0';
    headerObserver.observe(header);
});

// Typing animation for hero description
function typeText(element, text, speed = 30) {
    let i = 0;
    element.textContent = '';
    
    function type() {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// Start typing animation when page loads
document.addEventListener('DOMContentLoaded', () => {
    const heroDescription = document.querySelector('.hero-description');
    if (heroDescription) {
        const text = 'Crafting intelligent solutions through machine learning,\nfull-stack development, and innovative research.';
        // Start typing after a short delay to let other animations begin
        setTimeout(() => {
            typeText(heroDescription, text, 30);
        }, 1500);
    }
});
