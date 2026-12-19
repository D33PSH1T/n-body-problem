export class Simulation {
    constructor(bodies, deltaTime, gravitation) {
        this.bodies = bodies;
        this.deltaTime = deltaTime;
        this.gravitation = gravitation;
        this.curTime = 0;
        for (const body of bodies) body.setGConstant(gravitation);
    }

    // Semi-implizites Euler-Verfahren, ohne Softening.
    // Erst rechnen, dann den vollständigen Zustand übernehmen.
    calculateStep() {
        return this.bodies.map(body => {
            const acceleration = body.getForce(this.bodies).div(body.mass);
            const velocity = body.velocity.add(acceleration.mul(this.deltaTime));
            const position = body.position.add(velocity.mul(this.deltaTime));
            if (![velocity.x, velocity.y, position.x, position.y].every(Number.isFinite)) {
                throw new Error("Numerischer Fehler");
            }
            return { position, velocity };
        });
    }
    applyStep(states) {
        for (let i = 0; i < this.bodies.length; i++) {
            Object.assign(this.bodies[i], states[i]);
        }
        this.curTime += this.deltaTime;
    }
    step() { this.applyStep(this.calculateStep()); }
}
