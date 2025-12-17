class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('gameOverlay');
        this.overlayTitle = document.getElementById('overlayTitle');
        this.overlayText = document.getElementById('overlayText');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        
        // Game settings
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        
        // Game state
        this.snake = [{ x: 10, y: 10 }];
        this.food = {};
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.highScore = localStorage.getItem('snakeHighScore') || 0;
        this.gameRunning = false;
        this.gamePaused = false;
        this.gameInterval = null;
        this.gameSpeed = 150;
        
        // Initialize
        this.init();
        this.setupEventListeners();
        this.updateDisplay();
        this.showStartScreen();
    }
    
    init() {
        // Generate first food
        this.generateFood();
        this.highScoreElement.textContent = this.highScore;
    }
    
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            this.handleKeyPress(e);
        });
        
        // Prevent arrow keys from scrolling the page
        document.addEventListener('keydown', (e) => {
            if(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }
        });
        
        // Touch controls for mobile
        this.setupTouchControls();
    }
    
    setupTouchControls() {
        let startX, startY;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!startX || !startY) return;
            
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - startX;
            const deltaY = touch.clientY - startY;
            
            const minSwipeDistance = 30;
            
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                // Horizontal swipe
                if (Math.abs(deltaX) > minSwipeDistance) {
                    if (deltaX > 0) {
                        this.changeDirection(1, 0); // Right
                    } else {
                        this.changeDirection(-1, 0); // Left
                    }
                }
            } else {
                // Vertical swipe
                if (Math.abs(deltaY) > minSwipeDistance) {
                    if (deltaY > 0) {
                        this.changeDirection(0, 1); // Down
                    } else {
                        this.changeDirection(0, -1); // Up
                    }
                }
            }
            
            startX = null;
            startY = null;
        });
    }
    
    handleKeyPress(e) {
        switch(e.code) {
            case 'ArrowUp':
                if (this.dy !== 1) this.changeDirection(0, -1);
                break;
            case 'ArrowDown':
                if (this.dy !== -1) this.changeDirection(0, 1);
                break;
            case 'ArrowLeft':
                if (this.dx !== 1) this.changeDirection(-1, 0);
                break;
            case 'ArrowRight':
                if (this.dx !== -1) this.changeDirection(1, 0);
                break;
            case 'Space':
                if (!this.gameRunning) {
                    this.startGame();
                } else {
                    this.togglePause();
                }
                break;
            case 'KeyR':
                this.restartGame();
                break;
        }
    }
    
    changeDirection(dx, dy) {
        this.dx = dx;
        this.dy = dy;
    }
    
    startGame() {
        // Check if a direction has been set
        if (this.dx === 0 && this.dy === 0) {
            this.dx = 1; // Default direction: right
        }
        this.gameRunning = true;
        this.gamePaused = false;
        this.overlay.classList.add('hidden');
        this.hideOverlay();
        this.gameLoop();
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        if (this.gamePaused) {
            this.showOverlay('PAUSED', 'Press SPACE to continue');
        } else {
            this.hideOverlay();
        }
    }
    
    restartGame() {
        this.stopGame();
        this.snake = [{ x: 10, y: 10 }];
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.generateFood();
        this.updateDisplay();
        this.showStartScreen();
    }
    
    stopGame() {
        this.gameRunning = false;
        this.gamePaused = false;
        if (this.gameInterval) {
            clearInterval(this.gameInterval);
            this.gameInterval = null;
        }
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        this.gameInterval = setTimeout(() => {
            this.update();
            this.draw();
            this.gameLoop();
        }, this.gameSpeed);
    }
    
    update() {
        const head = { ...this.snake[0] };
        
        // Move snake
        head.x += this.dx;
        head.y += this.dy;
        
        // Check wall collision
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            this.gameOver();
            return;
        }
        
        // Check self collision
        for (let segment of this.snake) {
            if (head.x === segment.x && head.y === segment.y) {
                this.gameOver();
                return;
            }
        }
        
        this.snake.unshift(head);
        
        // Check food collision
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateDisplay();
            this.generateFood();
            
            // Increase speed slightly
            if (this.gameSpeed > 100) {
                this.gameSpeed -= 2;
            }
        } else {
            this.snake.pop();
        }
    }
    
    draw() {
        // Clear canvas with dark background
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid (optional aesthetic)
        this.drawGrid();
        
        // Draw snake
        this.drawSnake();
        
        // Draw food
        this.drawFood();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.tileCount; i++) {
            // Vertical lines
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            // Horizontal lines
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
    }
    
    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            
            if (index === 0) {
                // Snake head - more prominent
                this.ctx.fillStyle = '#00ff41';
                this.ctx.shadowColor = '#00ff41';
                this.ctx.shadowBlur = 15;
                this.ctx.fillRect(x + 2, y + 2, this.gridSize - 4, this.gridSize - 4);
                
                // Head details
                this.ctx.shadowBlur = 0;
                this.ctx.fillStyle = '#003300';
                this.ctx.fillRect(x + 6, y + 6, 4, 4);
                this.ctx.fillRect(x + 10, y + 6, 4, 4);
            } else {
                // Snake body
                const opacity = Math.max(0.3, 1 - (index * 0.05));
                this.ctx.fillStyle = `rgba(0, 255, 65, ${opacity})`;
                this.ctx.shadowColor = '#00ff41';
                this.ctx.shadowBlur = 8;
                this.ctx.fillRect(x + 3, y + 3, this.gridSize - 6, this.gridSize - 6);
            }
        });
        
        this.ctx.shadowBlur = 0;
    }
    
    drawFood() {
        const x = this.food.x * this.gridSize;
        const y = this.food.y * this.gridSize;
        
        // Pulsing effect for food
        const time = Date.now() * 0.005;
        const scale = 1 + Math.sin(time) * 0.1;
        const size = (this.gridSize - 4) * scale;
        const offset = (this.gridSize - size) / 2;
        
        this.ctx.fillStyle = '#ff0040';
        this.ctx.shadowColor = '#ff0040';
        this.ctx.shadowBlur = 20;
        this.ctx.fillRect(x + offset, y + offset, size, size);
        
        // Food highlight
        this.ctx.shadowBlur = 0;
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(x + offset + 2, y + offset + 2, size * 0.3, size * 0.3);
    }
    
    generateFood() {
        do {
            this.food = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === this.food.x && segment.y === this.food.y));
    }
    
    gameOver() {
        this.gameRunning = false;
        
        // Update high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            this.highScoreElement.textContent = this.highScore;
            this.showOverlay('NEW HIGH SCORE!', `Score: ${this.score}<br>Press R to restart`);
        } else {
            this.showOverlay('GAME OVER', `Score: ${this.score}<br>Press R to restart`);
        }
        
        // Visual feedback
        this.canvas.classList.add('shake');
        setTimeout(() => {
            this.canvas.classList.remove('shake');
        }, 500);
    }
    
    updateDisplay() {
        this.scoreElement.textContent = this.score;
    }
    
    showOverlay(title, text) {
        this.overlayTitle.textContent = title;
        this.overlayText.innerHTML = text;
        this.overlay.classList.remove('hidden');
    }
    
    hideOverlay() {
        this.overlay.classList.add('hidden');
    }
    
    showStartScreen() {
        this.showOverlay('SNAKE GAME', 'Press arrow keys to set direction, then SPACE to start');
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new SnakeGame();
    
    // Add some visual feedback for score updates
    const scoreElement = document.getElementById('score');
    const originalUpdateDisplay = game.updateDisplay;
    
    game.updateDisplay = function() {
        scoreElement.textContent = this.score;
        scoreElement.classList.add('pulse');
        setTimeout(() => {
            scoreElement.classList.remove('pulse');
        }, 200);
    };
});