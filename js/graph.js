export class ErrorGraph {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.points = [];
    }
    reset() { this.points = [[0, 0]]; }
    record(t, error) {
        this.points.push([t, error]);
        if (this.points.length > 601) this.points.shift();
    }
    draw() {
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        if (w < 80 || h < 60) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
        if (this.canvas.width !== pw || this.canvas.height !== ph) {
            this.canvas.width = pw; this.canvas.height = ph;
        }
        const ctx = this.ctx;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const left = 57, right = w - 12, top = 10, bottom = h - 24;
        const minT = this.points[0]?.[0] ?? 0;
        const maxT = Math.max(minT + 1, this.points.at(-1)?.[0] ?? 0);
        const maxE = Math.max(0.001, ...this.points.map(p => p[1]));
        const x = t => left + (t - minT) / (maxT - minT) * (right - left);
        const y = e => bottom - e / maxE * (bottom - top);
        ctx.font = "10px monospace"; ctx.fillStyle = "#aaaaaa";
        ctx.textAlign = "right"; ctx.textBaseline = "middle";
        for (let i = 0; i <= 4; i++) {
            const e = maxE * i / 4;
            ctx.strokeStyle = "#404040"; ctx.beginPath();
            ctx.moveTo(left, y(e)); ctx.lineTo(right, y(e)); ctx.stroke();
            ctx.fillText(Number(e.toPrecision(2)).toString(), left - 5, y(e));
        }
        ctx.textAlign = "left"; ctx.fillText(minT.toFixed(1), left, h - 11);
        ctx.textAlign = "right"; ctx.fillText(maxT.toFixed(1) + " s", right, h - 11);
        ctx.strokeStyle = "#82b3e3"; ctx.lineWidth = 1.5; ctx.beginPath();
        this.points.forEach(([t, e], i) => i ? ctx.lineTo(x(t), y(e)) : ctx.moveTo(x(t), y(e)));
        ctx.stroke();
    }
}
