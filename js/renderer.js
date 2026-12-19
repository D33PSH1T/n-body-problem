export class Renderer {
    constructor(canvas, axes) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.axes = axes;
        this.trails = [];
        this.maxTrailLength = 2000;
        this.resize();
    }
    resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = Math.max(1, this.canvas.clientWidth);
        this.height = Math.max(1, this.canvas.clientHeight);
        this.canvas.width = Math.round(this.width * dpr);
        this.canvas.height = Math.round(this.height * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const rangeX = this.axes.x[1] - this.axes.x[0];
        const rangeY = this.axes.y[1] - this.axes.y[0];
        this.scale = Math.min(this.width / rangeX, this.height / rangeY);
        this.centerX = (this.axes.x[0] + this.axes.x[1]) / 2;
        this.centerY = (this.axes.y[0] + this.axes.y[1]) / 2;
        this.minX = this.centerX - this.width / (2 * this.scale);
        this.maxX = this.centerX + this.width / (2 * this.scale);
        this.minY = this.centerY - this.height / (2 * this.scale);
        this.maxY = this.centerY + this.height / (2 * this.scale);
    }
    toCanvasX(x) { return this.width / 2 + (x - this.centerX) * this.scale; }
    toCanvasY(y) { return this.height / 2 - (y - this.centerY) * this.scale; }
    clear() {
        this.ctx.fillStyle = "#121212";
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
    getGridStep() {
        const steps = [10, 20, 50, 100, 200, 500, 1000];
        for (const step of steps) if (step * this.scale >= 45) return step;
        return 1000;
    }
    drawGrid(step = 100) {
        const ctx = this.ctx;
        ctx.strokeStyle = "#242424";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = Math.ceil(this.minX / step) * step; x <= this.maxX; x += step) {
            const px = this.toCanvasX(x);
            ctx.moveTo(px, 0);
            ctx.lineTo(px, this.height);
        }
        for (let y = Math.ceil(this.minY / step) * step; y <= this.maxY; y += step) {
            const py = this.toCanvasY(y);
            ctx.moveTo(0, py);
            ctx.lineTo(this.width, py);
        }
        ctx.stroke();
    }
    drawAxes() {
        const ctx = this.ctx;
        ctx.strokeStyle = "#6a6a6a";
        ctx.lineWidth = 1.5;
        const zeroX = this.toCanvasX(0), zeroY = this.toCanvasY(0);
        ctx.beginPath();
        ctx.moveTo(zeroX, 0);
        ctx.lineTo(zeroX, this.height);
        ctx.moveTo(0, zeroY);
        ctx.lineTo(this.width, zeroY);
        ctx.stroke();
    }
    drawLabels(step = 100) {
        const ctx = this.ctx;
        const zeroX = this.toCanvasX(0), zeroY = this.toCanvasY(0);
        ctx.fillStyle = "#aaaaaa";
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        for (let x = Math.ceil(this.minX / step) * step; x <= this.maxX; x += step) {
            if (x !== 0) ctx.fillText(x, this.toCanvasX(x), zeroY + 6);
        }
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        for (let y = Math.ceil(this.minY / step) * step; y <= this.maxY; y += step) {
            if (y !== 0) ctx.fillText(y, zeroX - 6, this.toCanvasY(y));
        }
        ctx.fillText("0", zeroX - 6, zeroY + 10);
        ctx.fillText("x", this.width - 10, zeroY - 10);
        ctx.textAlign = "left";
        ctx.fillText("y", zeroX + 8, 12);
    }
    recordTrails(bodies) {
        for (let i = 0; i < bodies.length; i++) {
            if (!this.trails[i]) this.trails[i] = [];
            this.trails[i].push({x: bodies[i].position.x, y: bodies[i].position.y});
            if (this.trails[i].length > this.maxTrailLength) this.trails[i].shift();
        }
    }
    drawTrails(bodies) {
        const ctx = this.ctx;
        ctx.lineWidth = 1;
        for (let i = 0; i < bodies.length; i++) {
            const trail = this.trails[i];
            if (!trail || trail.length < 2) continue;
            ctx.strokeStyle = "#" + bodies[i].color.toString(16).padStart(6, "0");
            ctx.setLineDash(bodies[i].reference ? [4, 4] : []);
            ctx.beginPath();
            ctx.moveTo(this.toCanvasX(trail[0].x), this.toCanvasY(trail[0].y));
            for (let j = 1; j < trail.length; j++) {
                ctx.lineTo(this.toCanvasX(trail[j].x), this.toCanvasY(trail[j].y));
            }
            ctx.lineTo(this.toCanvasX(bodies[i].position.x), this.toCanvasY(bodies[i].position.y));
            ctx.stroke();
        }
        ctx.setLineDash([]);
    }
    drawBodies(bodies) {
        const ctx = this.ctx;
        for (const body of bodies) {
            const x = this.toCanvasX(body.position.x), y = this.toCanvasY(body.position.y);
            const radius = Math.sqrt(body.size / Math.PI);
            ctx.fillStyle = "#" + body.color.toString(16).padStart(6, "0");
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            if (body.reference) {
                ctx.strokeStyle = ctx.fillStyle;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            } else {
                ctx.fill();
            }
        }
        // Referenzringe bleiben auch bei deckungsgleichen Körpern sichtbar.
        for (const body of bodies.filter(b => b.reference)) {
            ctx.strokeStyle = "#eeeeee";
            ctx.beginPath();
            ctx.arc(this.toCanvasX(body.position.x), this.toCanvasY(body.position.y),
                Math.sqrt(body.size / Math.PI) + 2, 0, 2 * Math.PI);
            ctx.stroke();
        }
    }
    renderFrame(bodies) {
        const gridStep = this.getGridStep();
        this.clear();
        this.drawGrid(gridStep);
        this.drawAxes();
        this.drawLabels(gridStep);
        this.drawTrails(bodies);
        this.drawBodies(bodies);
    }
}
