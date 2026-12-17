# SnoreStop — Don't mask it. Cancel it.
A free, hardware-independent, open-source investigation of selective acoustic snore attenuation. Version 0.2.3 is a **simulation and microphone analyser only**, not a real-time ANC headset driver. No masking, no microphone monitoring audio, no live anti-noise output.

## How to use
Follow the six large-screen steps: connect headphones, listen before, listen after, place the phone, measure snoring, finish. A separate settings cog contains recording upload, device concepts and advanced simulation controls. Use Next and Back to navigate; the demo can be skipped.

## Try it
Open the project's GitHub Pages site (once enabled), or serve the repo locally using `python3 -m http.server 8000` and open http://localhost:8000. Connect your noise-cancelling headphones, earbuds or sleep headband normally through the operating system to audition the original and simulated residual at low volume. Existing ANC can stay on; this is **not** a measurement of headphone performance or an override of firmware. Browser microphone input may default to the headset; select built-in input via OS/browser if available. Microphone requires HTTPS or localhost. Stop microphone before playback; audio remains local. Upload only recordings you are allowed to use (first channel, first 20 seconds, max 50 MB).

## Model
A deterministic synthetic snore or imported audio is downsampled to 8 kHz. A simulated reference microphone captures the source before a modeled primary path. Normalized filtered-x LMS adapts a 96-tap FIR control filter using an estimated secondary path and a residual error at a virtual ear. The primary and secondary paths are simplified fixed FIRs; the movement slider adds an unmodeled delay. Reduction is 20 log10(original RMS / residual RMS) across the whole simulation. It is not calibrated SPL or actual physical attenuation. Negative means modeled amplification. The reference, controller, and virtual ear are simulated; no anti-noise is emitted in real time. The model has a numerical control clamp, not a certified physical safety system.

## Hardware roadmap
1. Bench prototype: wired, independent low-latency controller (e.g. Teensy-class DSP) and synchronized multichannel interface; one reference microphone near noise source, one speaker and one error microphone at a dummy ear. Measure actual round-trip delay and secondary path before adaptation.
2. Expand to two speakers and two near-ear error microphones, then investigate flexible headband or pillow arrangements. Flat drivers need enough bass response; fit and head movement will affect results. Design for cable safety and comfort.
3. Add feedback detection, physical output limiting, watchdog, clipping and fault detection with immediate mute; verify on dummy head and calibrated measurement rig before any supervised listening. Never use the experimental system overnight or near someone's ears before safety validation. Maintain awareness of alarms.
4. Open hardware parts and wiring only after the interface/channel count and acoustic design are verified. No active-cancellation firmware in v0.2.3. A capture-only Bela starter sketch is provided but not verified on hardware.

Consumer Bluetooth headphones are listening devices only; real ANC needs access to low-latency microphone and speaker paths. Device presets here provide context, not hardware integration.

Research: [Ear Field Adaptive Noise Control for Snoring](https://doi.org/10.1109/JAS.2019.1911339), [RpiANC](https://github.com/psykulsk/RpiANC). SnoreStop uses its own simplified model, not their source code.

## Check the model
`node tests.js` (Node.js, no dependencies).

MIT license.

## Bench prototype revision A
The proposed parts, provisional signal wiring and safety/acceptance plan are in `hardware/README.md`. `bench.html` is available from Settings; its timing calculator and three-run comparison use manually measured values, not simulations. `hardware/bench_capture/render.cpp` is a muted, two-channel scope starter. Nothing has been ordered, wired, or tested on hardware yet.
