/**
 * Conway's Game of Life Implementation
 * A cellular automaton simulation
 */

class GameOfLife {
    constructor(canvas, cellSize = 14) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        // Logical size of a cell in CSS pixels
        this.cellSize = cellSize;

        // Grid dimensions are derived from the viewport so the board is
        // responsive. They start with sensible defaults and are recomputed
        // in resize().
        this.cols = 20;
        this.rows = 20;
        this.maxCols = 160;
        this.maxRows = 120;
        this.aspect = 0.6; // rows / cols

        // State variables
        this.grid = [];
        this.isRunning = false;
        this.generation = 0;
        this.animationId = null;
        this.speed = 150; // ms between generations

        // Drawing state (pointer / touch)
        this.isDrawing = false;
        this.paintValue = true;
        this.lastCell = null;

        // Fit the grid to the available space and render the first frame.
        this.resize();
    }

    /**
     * Recompute the grid dimensions from the available width, preserve the
     * overlapping part of the current grid, and size the canvas for crisp
     * rendering on high-DPI displays.
     */
    resize() {
        const parent = this.canvas.parentElement;
        const available = (parent ? parent.clientWidth : 0) || this.canvas.clientWidth || window.innerWidth;

        const cols = Math.min(this.maxCols, Math.max(20, Math.floor(available / this.cellSize)));
        const rows = Math.min(this.maxRows, Math.max(20, Math.round(cols * this.aspect)));

        // Preserve existing cells that still fit in the new grid.
        const oldGrid = this.grid;
        const oldCols = this.cols;
        const oldRows = this.rows;
        this.cols = cols;
        this.rows = rows;

        const next = new Array(cols * rows).fill(false);
        if (oldGrid && oldGrid.length) {
            const copyRows = Math.min(oldRows, rows);
            const copyCols = Math.min(oldCols, cols);
            for (let y = 0; y < copyRows; y++) {
                for (let x = 0; x < copyCols; x++) {
                    next[x + y * cols] = oldGrid[x + y * oldCols];
                }
            }
        }
        this.grid = next;

        this.applySize();
        this.draw();
        this.updateStats();
    }

    /**
     * Match the canvas backing store to the logical size scaled by the device
     * pixel ratio, and draw in logical (CSS) pixels.
     */
    applySize() {
        const dpr = window.devicePixelRatio || 1;
        const width = this.cols * this.cellSize;
        const height = this.rows * this.cellSize;

        this.canvas.width = Math.round(width * dpr);
        this.canvas.height = Math.round(height * dpr);
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';

        // Reset and scale so all drawing uses logical coordinates.
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setCell(index, value) {
        if (index >= 0 && index < this.grid.length) {
            this.grid[index] = value;
        }
    }

    getCell(x, y) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
            return false; // Treat out-of-bounds as dead
        }
        return this.grid[x + y * this.cols];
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
        const nextGrid = new Array(this.grid.length).fill(false);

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
                }
                // Otherwise the cell is dead (under/overpopulation)
            }
        }

        this.grid = nextGrid;
        this.generation++;
    }

    draw() {
        const ctx = this.ctx;
        const width = this.cols * this.cellSize;
        const height = this.rows * this.cellSize;
        const cs = this.cellSize;

        // Clear with a dark background
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        // Subtle grid lines
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        for (let x = 0; x <= this.cols; x++) {
            ctx.beginPath();
            ctx.moveTo(x * cs, 0);
            ctx.lineTo(x * cs, height);
            ctx.stroke();
        }
        for (let y = 0; y <= this.rows; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * cs);
            ctx.lineTo(width, y * cs);
            ctx.stroke();
        }

        // Live cells with a soft glow
        ctx.shadowColor = '#0F8AFD';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#0F8AFD';
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                if (this.grid[x + y * this.cols]) {
                    ctx.fillRect(x * cs + 2, y * cs + 2, cs - 4, cs - 4);
                }
            }
        }
        ctx.shadowBlur = 0;
    }

    randomize() {
        for (let i = 0; i < this.grid.length; i++) {
            this.grid[i] = Math.random() < 0.3; // 30% chance of being alive
        }
        this.generation = 0;
    }

    clear() {
        this.grid = new Array(this.cols * this.rows).fill(false);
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
        for (const cell of this.grid) {
            if (cell) alive++;
        }

        const genEl = document.getElementById('gen-count');
        const aliveEl = document.getElementById('alive-count');
        const totalEl = document.getElementById('total-count');

        if (genEl) genEl.textContent = this.generation;
        if (aliveEl) aliveEl.textContent = alive;
        if (totalEl) totalEl.textContent = this.grid.length;
    }

    // --- Drawing on the grid ------------------------------------------------

    /**
     * Map a pointer event (client coordinates) to a grid cell. The canvas CSS
     * size matches the logical size, so we divide by the cell size directly.
     */
    cellFromEvent(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = Math.floor((e.clientX - rect.left) / this.cellSize);
        const y = Math.floor((e.clientY - rect.top) / this.cellSize);
        return { x, y };
    }

    /** Set a single cell; repaint immediately when the simulation is paused. */
    paintCell(x, y, value) {
        if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return;
        const index = x + y * this.cols;
        if (this.grid[index] !== value) {
            this.grid[index] = value;
            if (!this.isRunning) {
                this.draw();
                this.updateStats();
            }
        }
    }

    /** Paint a continuous line of cells so fast drags don't leave gaps. */
    paintStroke(x0, y0, x1, y1, value) {
        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = dx - dy;
        let x = x0;
        let y = y0;

        for (;;) {
            this.paintCell(x, y, value);
            if (x === x1 && y === y1) break;
            const e2 = 2 * err;
            if (e2 > -dy) { err -= dy; x += sx; }
            if (e2 < dx) { err += dx; y += sy; }
        }
    }

    handlePointerDown(e) {
        const { x, y } = this.cellFromEvent(e);
        // A click toggles based on the first cell: dead -> draw, live -> erase.
        this.paintValue = !this.getCell(x, y);
        this.isDrawing = true;
        this.lastCell = { x, y };
        this.paintCell(x, y, this.paintValue);
        e.preventDefault();
    }

    handlePointerMove(e) {
        if (!this.isDrawing) return;
        const { x, y } = this.cellFromEvent(e);
        const last = this.lastCell || { x, y };
        this.paintStroke(last.x, last.y, x, y, this.paintValue);
        this.lastCell = { x, y };
        e.preventDefault();
    }

    handlePointerUp() {
        this.isDrawing = false;
        this.lastCell = null;
    }
}

// Initialize the game
const canvas = document.getElementById('game-canvas');
const game = new GameOfLife(canvas);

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

    // Keep the board fitted to the viewport.
    window.addEventListener('resize', () => game.resize());
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => game.resize()).observe(canvas.parentElement || document.body);
    }

    // Draw / erase cells directly on the board (mouse + touch + pen).
    canvas.addEventListener('pointerdown', (e) => game.handlePointerDown(e));
    canvas.addEventListener('pointermove', (e) => game.handlePointerMove(e));
    window.addEventListener('pointerup', () => game.handlePointerUp());
    window.addEventListener('pointercancel', () => game.handlePointerUp());

    // Initial random pattern once the layout is settled.
    game.randomize();
    game.draw();
    game.updateStats();
});
