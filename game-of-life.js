/**
 * Conway's Game of Life Implementation
 * A cellular automaton simulation
 */

class GameOfLife {
    constructor(canvas, columns = 80, rows = 60) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Grid dimensions and cell size
        this.cols = columns;
        this.rows = rows;
        this.cellSize = 15;
        
        // Canvas sizing (with border padding)
        const canvasWidth = this.cols * this.cellSize + 40;
        const canvasHeight = this.rows * this.cellSize + 20;
        this.canvas.width = canvasWidth;
        this.canvas.height = canvasHeight;
        
        // State variables
        this.grid = [];
        this.isRunning = false;
        this.generation = 0;
        this.animationId = null;
        this.speed = 150; // ms between generations
        
        // Initialize grid
        this.initGrid();
    }

    initGrid() {
        for (let i = 0; i < this.cols * this.rows; i++) {
            this.grid[i] = false;
        }
    }

    setCell(index, value) {
        if (index >= 0 && index < this.grid.length) {
            this.grid[index] = value;
        }
    }

    getCell(x, y) {
        const index = x + y * this.cols;
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
            return false; // Treat out-of-bounds as dead
        }
        return this.grid[index];
    }

    countNeighbors(x, y) {
        let sum = 0;
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                sum += this.getCell(x + i, y + j);
            }
        }
        return sum;
    }

    update() {
        const nextGrid = [...this.grid];
        
        for (let x = 0; x < this.cols; x++) {
            for (let y = 0; y < this.rows; y++) {
                const index = x + y * this.cols;
                const cell = this.grid[index];
                const neighbors = this.countNeighbors(x, y);
                
                // Apply Conway's rules
                if (cell && (neighbors === 2 || neighbors === 3)) {
                    nextGrid[index] = true; // Survival
                } else if (!cell && neighbors === 3) {
                    nextGrid[index] = true; // Birth
                } else {
                    nextGrid[index] = false; // Under/overpopulation
                }
            }
        }
        
        this.grid = nextGrid;
        this.generation++;
    }

    draw() {
        const ctx = this.ctx;
        
        // Clear canvas with black background
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(20, 10, this.cols * this.cellSize, this.rows * this.cellSize);
        
        // Draw live cells
        for (let i = 0; i < this.grid.length; i++) {
            if (this.grid[i]) {
                const x = (i % this.cols) * this.cellSize + 20;
                const y = Math.floor(i / this.cols) * this.cellSize + 10;
                
                // Add some glow effect
                ctx.shadowColor = '#0F8AFD';
                ctx.shadowBlur = 10;
                
                ctx.fillStyle = '#0F8AFD';
                ctx.fillRect(x + 2, y + 2, this.cellSize - 4, this.cellSize - 4);
                
                // Remove glow
                ctx.shadowBlur = 0;
            }
        }
        
        // Draw grid lines (optional, subtle)
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        for (let x = 0; x <= this.cols * this.cellSize; x += this.cellSize) {
            ctx.beginPath();
            ctx.moveTo(x + 20, 10);
            ctx.lineTo(x + 20, this.rows * this.cellSize + 10);
            ctx.stroke();
        }
        for (let y = 0; y <= this.rows * this.cellSize; y += this.cellSize) {
            ctx.beginPath();
            ctx.moveTo(20, y + 10);
            ctx.lineTo(this.cols * this.cellSize + 20, y + 10);
            ctx.stroke();
        }
    }

    randomize() {
        for (let i = 0; i < this.grid.length; i++) {
            this.grid[i] = Math.random() < 0.3; // 30% chance of being alive
        }
        this.generation = 0;
    }

    clear() {
        this.initGrid();
        this.generation = 0;
    }

    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.loop();
        }
    }

    stop() {
        if (this.isRunning) {
            this.isRunning = false;
            cancelAnimationFrame(this.animationId);
        }
    }

    toggle() {
        if (this.isRunning) {
            this.stop();
        } else {
            this.start();
        }
    }

    step() {
        this.update();
        this.draw();
        this.updateStats();
    }

    loop() {
        if (!this.isRunning) return;
        
        this.update();
        this.draw();
        this.updateStats();
        
        this.animationId = requestAnimationFrame(() => {
            setTimeout(() => this.loop(), this.speed);
        });
    }

    updateStats() {
        let alive = 0;
        for (let cell of this.grid) {
            if (cell) alive++;
        }
        
        const genEl = document.getElementById('gen-count');
        const aliveEl = document.getElementById('alive-count');
        const totalEl = document.getElementById('total-count');
        
        if (genEl) genEl.textContent = this.generation;
        if (aliveEl) aliveEl.textContent = alive;
        if (totalEl) totalEl.textContent = this.grid.length;
    }
}

// Initialize the game
const canvas = document.getElementById('game-canvas');
const game = new GameOfLife(canvas, 80, 60);

// UI Controls
document.addEventListener('DOMContentLoaded', () => {
    const btnStart = document.getElementById('btn-start');
    const btnStop = document.getElementById('btn-stop');
    const btnStep = document.getElementById('btn-step');
    const btnRandom = document.getElementById('btn-random');
    const btnClear = document.getElementById('btn-clear');

    if (btnStart) {
        btnStart.addEventListener('click', () => game.start());
    }
    
    if (btnStop) {
        btnStop.addEventListener('click', () => game.stop());
    }
    
    if (btnStep) {
        btnStep.addEventListener('click', () => game.step());
    }
    
    if (btnRandom) {
        btnRandom.addEventListener('click', () => {
            game.randomize();
            game.draw();
            game.updateStats();
        });
    }
    
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            game.clear();
            game.draw();
            game.updateStats();
        });
    }

    // Initial draw
    game.randomize();
    game.draw();
    game.updateStats();
});
