# SPEC — Vibe coding, 30 s

GOAL:   The viewer understands that vibe coding means describing the result in plain language and steering while the code assembles itself — and that the conversation is the new interface.
OUTPUT: HyperFrames, 1920 × 1080, 30 fps.
TIME:   30 s × 30 fps = 900 frames. No music bed (no signed-in source), so no BPM grid; beats land at 0, 5, 9, 13, 20, 23, 28 s.

LOOK:   Ground #123A2E, matte studio floor with a horizon at y=0.62 of frame, 1% grain, no gradient. Ink #F4EFE6. Accent #FFC24A, used on one word per shot and the payoff only.
        Display: Inter 900, 148 px (13.7% of frame height), tracking -0.045em. Body: Inter 500, 46 px (4.3%). Code tokens: JetBrains Mono 500, 26 px on clay.
        Medium: 3D studio, matte clay tokens (roughness 0.55, metalness 0), warm key from upper left, cool rim from behind, 0.28 contact shadow under the heap; shadow blur 26 px, opacity 0.35.
        Light/depth: key intensity 2.2, rim 1.1, ambient 0.55; vignette 4%, grain 1%.

OBJECTS: A code token: a matte clay slab 0.62 × 0.22 × 0.08, with a real monospace glyph texture, a beveled edge and a contact shadow — not a glowing bar. A screen: a flat rounded panel 6.2 × 3.5 with a 0.08 bezel and a UI texture (header bar, 3 cards, one amber button), readable at 1080. A cursor: a small warm-white arrow with a 2 px amber click mark. A prompt line: one sentence, 9 words, in the ink colour on a flat amber rule.

MOTION: enter = expo.out, 0.42 s; move = power2.inOut, 0.65 s; exit = power3.in, 0.22 s; camera = power2.inOut, 1.1 s. Token snap = back.out(1.25), 0.75 s, stagger 0.012 s. Hero move per shot only; secondary moves 60% of the distance, starting 120 ms later. No loops, no idle float on landed titles.

SHOTS:  0.0–5.0   Hook. Heap jams; an error underline lands on one token; more tokens stack on. Reads: "the old way stalls". Hand-off: the cursor leaves a red line.
        5.0–9.0   Tension. Token count climbs to 64, error count ticks 1→4 in amber. Reads: "more typing, more errors". Hand-off: one token slides to the centre.
        9.0–13.0  Reveal. The centred token widens into the title "Vibe coding"; one word in amber. Reads: the name. Hand-off: the title shrinks into the first line of the prompt.
        13.0–20.0 Proof. A plain sentence is written as one rule; tokens fly from the heap into a grid, then become a screen that boots its UI. Reads: "describe → it assembles". Hand-off: the screen fills the frame.
        20.0–23.0 Steer. The cursor changes one word in the prompt; the UI's accent card moves to a new layout in 0.65 s. Reads: "you steer, it adjusts". Hand-off: the cursor clicks the amber button.
        23.0–28.0 Payoff. Camera dives through the screen into the running app; the UI grows past the lens and the frame becomes the product. Reads: the result is real and moving. Hand-off: a final line rises on the product frame.
        28.0–30.0 End. "Describe the result. Shape it as it builds." holds 2 s, last word in amber; no logo.

BANNED: dark void with small floating things; glow, bloom, neon, particles; purple/blue gradients, glass cards; cream paper, serif, numbered labels, mono caps chips; everything centred; all elements fading and sliding up; three cards in a row as a layout stand-in; a docked logo; titles that keep drifting after landing; slow creeping scale.

QA:     Frame 0 = lit heap, never black. Frame 150 (5 s) = error count 4. Frame 300 (10 s) = title landed. Frame 450 (15 s) = tokens mid-flight. Frame 600 (20 s) = screen booted. Frame 750 (25 s) = camera inside the UI. Frame 870 (29 s) = final line held dead still.
