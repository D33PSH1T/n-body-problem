import { Vector } from "./vector.js";

export class Body {
    constructor(mass, position, velocity, color, size) {
        this.mass = mass;
        this.position = position;
        this.velocity = velocity;
        this.color = color;
        this.size = size;
        this._G = 1;
    }
    getForce(bodies) {
        let forces = new Vector(0, 0);
        for (const body of bodies) {
            if (this === body) continue;
            const r = body.position.sub(this.position);
            const dist = r.norm();
            if (dist === 0) throw new Error("Distance between bodies is zero");
            const direction = r.div(dist);
            const force = this._G * this.mass * body.mass / (dist * dist);
            forces = forces.add(direction.mul(force));
        }
        return forces;
    }
    updateVelocity(bodies, deltaTime) {
        this.velocity = this.velocity.add(this.getForce(bodies).div(this.mass).mul(deltaTime));
    }
    updatePosition(deltaTime) {
        this.position = this.position.add(this.velocity.mul(deltaTime));
    }
    setGConstant(g) { this._G = g; }
}
