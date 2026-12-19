import { Renderer } from "./renderer.js";
import { Scenario } from "./scenarios.js";
import { ErrorGraph } from "./graph.js";

const $ = id => document.getElementById(id);
const play = $("play-pause"), speedSelect = $("speed"), error = $("error-message");
const sidebar = $("sidebar"), menu = $("menu-toggle");
const tabs = [...document.querySelectorAll("#tabs button")];
const steps = [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];
const settings = { planets: 2, massExponent: 2, dx: 0.2, dt: 0.02 };
let data;
try {
    const response = await fetch("./data/scenarios.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    data = await response.json();
} catch (e) {
    error.textContent = "Anfangsbedingungen konnten nicht geladen werden. Bitte Seite neu laden.";
    error.hidden = false;
    play.disabled = $("reset").disabled = true;
    throw e;
}
const renderer = new Renderer($("simulation"), data.axes);
const graph = new ErrorGraph($("error-graph"));
let mode = "orbit", world;
let running = false, animationId = null, speed = Number(speedSelect.value);
let lastTime = 0, targetTime = 0, nextTrail = 0.04, nextGraph = 0.1;
const fmt = (n, digits = 3) => n.toLocaleString("de-DE", {maximumFractionDigits: digits});
const formatError = n => n !== 0 && (n < 0.001 || n >= 1e6) ? n.toExponential(2) : fmt(n, 3);

function updatePlayIcon() {
    $("play-icon").innerHTML = running ? '<path d="M9 5V19 M15 5V19"/>' : '<path d="M8 5L19 12L8 19Z"/>';
    play.title = running ? "Pause" : "Start";
    play.setAttribute("aria-label", play.title);
}
function updateInfo() {
    $("info-count").textContent = mode === "sensitivity" ? "10 × 3 Körper" : mode === "prediction" ? "2 × 3 Körper" : `n = ${world.bodies.length}`;
    $("info-time").textContent = `t = ${world.curTime.toFixed(3)} s`;
    $("info-step").textContent = `Δt = ${world.deltaTime} s`;
    const outside = world.bodies.filter(b => b.position.x < renderer.minX || b.position.x > renderer.maxX || b.position.y < renderer.minY || b.position.y > renderer.maxY).length;
    $("info-offscreen").hidden = outside === 0;
    $("info-offscreen").textContent = `${outside} außerhalb des Bildes`;
    $("info-error").hidden = mode === "orbit";
    if (mode !== "orbit") {
        const value = formatError(world.deviation());
        $("info-error").textContent = mode === "sensitivity" ? `Δr max = ${value}` : `ε = ${value}`;
        if (mode === "prediction") $("error-value").textContent = `ε = ${value}`;
    }
}
function draw() {
    renderer.renderFrame(world.bodies);
    updateInfo();
    if (mode === "prediction") graph.draw();
}
function updateSettings() {
    $("planet-value").textContent = settings.planets;
    $("mass-value").textContent = `${fmt(10 ** settings.massExponent, 2)} : 1`;
    $("dx-value").textContent = fmt(settings.dx, 2);
    $("dt-value").textContent = `${fmt(settings.dt, 4)} s`;
}
function updateColorLegend() {
    if (mode !== "sensitivity") return;
    const legend = $("color-legend");
    legend.replaceChildren();
    world.systems.forEach((system, i) => {
        const span = document.createElement("span");
        span.style.borderColor = "#" + system.bodies[0].color.toString(16).padStart(6, "0");
        span.textContent = fmt(i * settings.dx, 2);
        legend.append(span);
    });
}
function pauseSimulation() {
    running = false;
    if (animationId !== null) cancelAnimationFrame(animationId);
    animationId = null;
    updatePlayIcon();
}
function resetSimulation() {
    pauseSimulation();
    world = new Scenario(mode, data, settings);
    targetTime = 0; nextTrail = 0.04; nextGraph = 0.1;
    renderer.trails = [];
    renderer.recordTrails(world.bodies);
    graph.reset();
    error.hidden = true;
    play.disabled = false;
    updateSettings(); updateColorLegend();
    renderer.resize(); draw();
}
// Die Zielzeit wächst mit real verstrichener Zeit, nicht mit der Bildrate.
function updateClock(now) {
    targetTime += Math.max(0, (now - lastTime) / 1000) * speed;
    lastTime = now;
}
function animate(now) {
    if (!running) return;
    updateClock(now);
    try {
        let count = 0;
        // Rückstand bleibt erhalten; ein Frame wird nicht endlos blockiert.
        while (world.curTime + world.deltaTime <= targetTime + 1e-10 && count < 300) {
            world.step(); count++;
            if (world.curTime + 1e-10 >= nextTrail) {
                renderer.recordTrails(world.bodies);
                nextTrail = (Math.floor((world.curTime + 1e-10) / 0.04) + 1) * 0.04;
            }
            if (mode === "prediction" && world.curTime + 1e-10 >= nextGraph) {
                graph.record(world.curTime, world.deviation());
                nextGraph = (Math.floor((world.curTime + 1e-10) / 0.1) + 1) * 0.1;
            }
        }
        draw();
    } catch (e) {
        console.error(e); pauseSimulation();
        error.textContent = "Numerischer Fehler. Bitte zurücksetzen.";
        error.hidden = false; play.disabled = true;
        draw(); return;
    }
    animationId = requestAnimationFrame(animate);
}
play.addEventListener("click", () => {
    if (running) { updateClock(performance.now()); pauseSimulation(); }
    else { running = true; lastTime = performance.now(); updatePlayIcon(); animationId = requestAnimationFrame(animate); }
});
$("reset").addEventListener("click", resetSimulation);
speedSelect.addEventListener("change", () => {
    if (running) updateClock(performance.now());
    speed = Number(speedSelect.value);
});
menu.addEventListener("click", () => {
    sidebar.hidden = !sidebar.hidden;
    menu.setAttribute("aria-expanded", String(!sidebar.hidden));
});
function switchMode(next) {
    if (mode === next) return;
    mode = next;
    tabs.forEach(tab => tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode)));
    for (const name of ["orbit", "sensitivity", "prediction"]) $(name + "-settings").hidden = mode !== name;
    $("comparison").hidden = mode !== "prediction";
    $("workspace").classList.toggle("prediction", mode === "prediction");
    resetSimulation();
}
tabs.forEach(tab => tab.addEventListener("click", () => switchMode(tab.dataset.mode)));
for (const [id, key, convert] of [
    ["planet-count", "planets", Number], ["central-mass", "massExponent", Number],
    ["delta-x", "dx", Number], ["delta-t", "dt", value => steps[Number(value)]]
]) {
    $(id).addEventListener("input", event => {
        settings[key] = convert(event.target.value);
        resetSimulation();
    });
}
window.addEventListener("resize", () => { renderer.resize(); draw(); });
// Im Hintergrund bewusst pausieren, kein minutenlanges Nachholen.
document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) { updateClock(performance.now()); pauseSimulation(); }
});
resetSimulation();
