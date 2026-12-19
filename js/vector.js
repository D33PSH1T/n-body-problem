export class Vector {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
    add(other) { return new Vector(this.x + other.x, this.y + other.y); }
    sub(other) { return new Vector(this.x - other.x, this.y - other.y); }
    mul(k) { return new Vector(this.x * k, this.y * k); }
    div(k) {
        if (k === 0) return new Vector(0, 0);
        return new Vector(this.x / k, this.y / k);
    }
    norm() { return Math.hypot(this.x, this.y); }
    toArray() { return [this.x, this.y]; }
    equals(other) { return this.x === other.x && this.y === other.y; }
}
