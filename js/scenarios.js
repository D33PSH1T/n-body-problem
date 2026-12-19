import { Vector } from "./vector.js";
import { Body } from "./body.js";
import { Simulation } from "./simulation.js";

const colors = [0x82b3e3, 0xe58a70, 0x8ebd99, 0xbc99db, 0xeac65c,
    0x65d4d8, 0xee93c0, 0xe6a45e, 0xb1b5ff, 0xdddddd];
const fixedStep = 0.005;
const orbitStep = 0.002;
const referenceStep = 0.0005;

function orbitSystem(data, settings) {
    const ratio = 10 ** settings.massExponent;
    // G wird je Modell normiert, so dass G*(M+m) konstant bleibt.
    // Dies entspricht einer Wahl der Zeiteinheit; M/m bleibt unverändert.
    const gravity = data.orbit.pairGravity / (ratio + 1);
    const sun = new Body(ratio, new Vector(0, 0), new Vector(0, 0), 0xffff00, 220);
    const planets = data.orbit.planetPositions.slice(0, settings.planets).map((p, i) => {
        const position = new Vector(...p);
        const r = position.norm();
        const speed = Math.sqrt(gravity * (ratio + 1) / r);
        const velocity = new Vector(-position.y / r, position.x / r).mul(speed);
        return new Body(1, position, velocity, colors[i], 32);
    });
    const bodies = [sun, ...planets];
    const momentum = bodies.reduce((sum, b) => sum.add(b.velocity.mul(b.mass)), new Vector(0, 0));
    const totalMass = bodies.reduce((sum, b) => sum + b.mass, 0);
    const drift = momentum.div(totalMass);
    for (const b of bodies) b.velocity = b.velocity.sub(drift);
    return new Simulation(bodies, orbitStep, gravity);
}

function multiBody(data, count, color, dx, dt, reference = false) {
    // Identische Grundkonfiguration pro System; nur Körper 1 erhält den Positionsversatz.
    const initialBodies = [...data.threeBody.bodies, ...data.threeBody.additionalBodies];
    const bodies = initialBodies.slice(0, count).map((b, i) => {
        const position = new Vector(...b.position);
        if (i === 0) position.x += dx;
        const body = new Body(b.mass, position, new Vector(...b.velocity), color, b.size);
        body.reference = reference;
        return body;
    });
    return new Simulation(bodies, dt, data.threeBody.gravitation);
}

// Ein Welt-Schritt aktualisiert alle unabhängigen Systeme auf dieselbe Zeit.
export class Scenario {
    constructor(mode, data, settings) {
        this.mode = mode;
        if (mode === "orbit") {
            this.systems = [orbitSystem(data, settings)];
            this.deltaTime = orbitStep;
        } else if (mode === "sensitivity") {
            this.systems = colors.map((color, i) => multiBody(data, settings.sensitivityCount ?? 3, color, i * settings.dx, fixedStep));
            this.deltaTime = fixedStep;
        } else {
            this.deltaTime = settings.dt;
            this.systems = [multiBody(data, settings.predictionCount ?? 3, 0xeeeeee, 0, referenceStep, true),
                            multiBody(data, settings.predictionCount ?? 3, 0x82b3e3, 0, settings.dt)];
            this.referenceSteps = Math.round(settings.dt / referenceStep);
        }
        this.bodies = this.systems.flatMap(s => s.bodies);
        this.ticks = 0;
    }
    get curTime() { return this.ticks * this.deltaTime; }
    step() {
        if (this.mode !== "prediction") {
            const states = this.systems.map(s => s.calculateStep());
            this.systems.forEach((s, i) => s.applyStep(states[i]));
        } else {
            const [ref, trial] = this.systems;
            const trialStates = trial.calculateStep();
            // Falls ein Referenz-Teilschritt fehlschlägt, gemeinsamen Zustand erhalten.
            const oldStates = ref.bodies.map(b => ({position: b.position, velocity: b.velocity}));
            const oldTime = ref.curTime;
            try {
                for (let i = 0; i < this.referenceSteps; i++) ref.step();
            } catch (error) {
                ref.bodies.forEach((b, i) => Object.assign(b, oldStates[i]));
                ref.curTime = oldTime;
                throw error;
            }
            trial.applyStep(trialStates);
        }
        this.ticks++;
    }
    deviation() {
        if (this.mode === "orbit") return 0;
        const first = this.systems[0].bodies;
        let max = 0;
        for (const system of this.systems.slice(1)) {
            system.bodies.forEach((b, i) => {
                max = Math.max(max, b.position.sub(first[i].position).norm());
            });
        }
        return max;
    }
}
