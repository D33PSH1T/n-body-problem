# N-Körper-Simulation – drei Experimente

Statische Website mit HTML, CSS, ES-Modulen und Canvas 2D. Kein Backend, keine externen Bibliotheken.

## Start
Im Projektverzeichnis `python3 -m http.server 8000` aufrufen oder den Ordner auf Apache kopieren. Die index.html über HTTP aufrufen, nicht per Doppelklick.

- **Regelmäßigkeit & Chaos:** 1–10 Planeten, Zentralmasse relativ zur Planetenmasse (1:1 bis 10.000:1). Tangentiale Anfangsgeschwindigkeiten und Schwerpunktgeschwindigkeit angepasst. Damit die Bewegung bei beiden Extremen beobachtbar bleibt, wird die Modell-Zeiteinheit durch G_eff = 1.500.000/(M+1) je Massenverhältnis normiert. Das verändert nicht das Massenverhältnis, aber die absolute zeitliche Skala zwischen verschiedenen Einstellungen. Nicht als SI-Sonnensystem interpretieren.
- **Anfangsbedingungen:** 10 unabhängige Systeme mit jeweils 3–10 Körpern. Nur der erste Körper wird in x-Richtung um i·Δx verschoben. Die Körperzahl kann unabhängig von der Vorhersagbarkeit eingestellt werden.
- **Vorhersagbarkeit:** zwei unabhängige Systeme mit jeweils 3–10 Körpern, gleiche Anfangsbedingungen, dieselbe semi-implizite Euler-Methode. Weiß gestrichelt: Referenz mit 0,0005 s. Blau: einstellbare Schrittweite. Δd max ist die maximale Distanz entsprechender Körper zur Referenz zur gleichen Simulationszeit, nicht der exakte Fehler. Diagramm enthält die letzten etwa 60 s. Kleine Schrittweiten garantieren bei chaotischer Dynamik keine dauerhaft geringe Abweichung.

## Code
- data/scenarios.json: aktive feste Grundkonfigurationen; zusätzliche Körper für die beiden Vergleichsexperimente stehen in threeBody.additionalBodies. Die ursprünglichen Dreikörper-Startbedingungen bleiben unverändert.
- js/scenarios.js: Erzeugung und Synchronisation der unabhängigen Systeme.
- js/vector.js, body.js, simulation.js: Physik ohne Softening; bei ungültigen Werten wird pausiert.
- js/renderer.js, graph.js: Canvas-Darstellung, maximal 2.000 tatsächliche Positionsproben je Körper, im Abstand von etwa 0,04 s Simulationszeit (oder länger bei grober Schrittweite).
- js/main.js: UI, Zeitsteuerung und Zustandswechsel. ×1 entspricht einer Modellsekunde pro realer Sekunde, solange das Gerät mithalten kann; Anzeige quantisiert auf die Schrittweite. Bei Rückstand wird nachgerechnet, im Hintergrund pausiert. Tab- und Parameterwechsel setzen die Bewegung zurück und behalten die gewählten Einstellungen. Die Wiedergabegeschwindigkeit bleibt erhalten.

Die Demonstrationen illustrieren mögliche chaotische Dynamik. Ein visueller Unterschied oder numerischer Vergleich allein ist kein mathematischer Chaosnachweis. Nahe Begegnungen können zu großen numerischen Fehlern führen, auch wenn die Zahlen endlich bleiben.
