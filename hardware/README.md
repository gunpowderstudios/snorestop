# SnoreStop — bench prototype, revision A (planning only)

**Status: component candidates and signal wiring only. Not built or electrically validated. No live anti-noise firmware is enabled. Do not wear this rig or use it unattended/overnight.** This single-ear bench experiment deliberately avoids Bluetooth and headbands until attenuation is demonstrated.

## Proposed parts (UK, December 2026)
| Qty | Candidate | Reason / estimated cost |
|---:|---|---|
| 1 | Bela Gem Stereo starter kit (PocketBeagle 2 included) | Synchronous 2-in/2-out, vendor typical <1 ms round trip; £132 incl. VAT quoted by UK reseller. |
| 2 | Adafruit MAX4466 microphone module (1063 / ADA1063) | Fixed adjustable gain, no AGC; approx £6.70 each. |
| 1 | Adafruit PAM8302 mono amplifier (2130 / ADA2130) | Analog input, trim, shutdown; allow £7–10. |
| 1 | Visaton FRS 8, 8 Ω (article 2004) | Bench cancellation driver, specified 100–20,000 Hz at -10 dB; approx £16.74. Not a wearable driver. |
| 1 | Olimex BB-PWR-8009 3.3 V regulator module or equivalent regulated supply | For both microphone boards; budget £5–10. |
| 1 | Existing wired powered speaker and audio player | Reproduce identical snore recordings, no wireless playback needed. |
| — | 3.5 mm stereo breakout cables, breadboard, 2 x 10 µF non-polar capacitors, 2 x 22 kΩ and 2 x 10 kΩ resistors, switch, wiring, regulated 5 V supply, printed jig | Allow £20–35; check connectors and current rating before order. |
| — | Multimeter and oscilloscope / access to someone with one | Needed for electrical level and delay checks; calibrated sound-level meter for acoustic safety. Borrow if possible. |

**Indicative £194–217 excluding delivery, measurement tools, existing playback speaker and printer.** No order placed. Exact stock, connector breakout, board revision, input operating range and power arrangement need verification before purchase; this is not a verified final BOM. An electronics reviewer should inspect the bench wiring before powering it.

## Why this controller?

2 synchronized audio inputs are required (reference and error), plus 1 output. Bela Gem Stereo provides 2 in / 2 out, up to 24-bit / 96 kHz, C++ real-time environment, and documented electrical loopback latency test. Vendor's typical latency is not the complete control-path latency and does not guarantee convergence. Its open hardware and software are a good fit for the project. Older Bela Mini is no longer manufactured. Teensy is a possible lower-cost alternative but its standard 128-sample audio blocks at 44.1 kHz last about 2.9 ms, before converter and processing delays.

## Physical layout

- A powered source speaker plays a recorded snore at modest fixed volume.
- Reference mic sits about 5–10 cm from that source.
- Error mic is fixed in a printed dummy-ear holder about 1 m away.
- Cancellation speaker in its own small baffle is 5–10 cm from error mic. Secure all mounts and mark their positions.
- Separate the reference mic from cancellation speaker acoustically as much as possible. Do not use a person, headphones, or ears as the measurement target.

The sound speed is approximately 343 m/s near room temperature. An extra 0.9 m of travel gives only ~2.62 ms of acoustic warning. If the controller plus secondary speaker path takes longer than that, broadband feedforward cancellation cannot reliably arrive at the error mic in time. Measure the actual primary and secondary impulse responses; the geometry estimate is not proof.

## Proposed electrical connections (review before wiring)
All electrical items below are low-voltage DC only. Switch power off before changing connections. Do not improvise mains wiring.

- Power both MAX4466 modules from a regulated 3.3 V supply; common signal ground with Bela audio input sleeve. Verify all rails and polarity before connecting. Do not tie unrelated positive rails together.
- **Reference mic OUT → 10 µF nonpolar series capacitor → 22 kΩ series resistor → input L (tip).** From that input node, 10 kΩ to sleeve ground.
- **Error mic OUT → identical AC-coupled attenuator → input R (ring).** Return both to input sleeve. This is a conservative provisional interface for the unbalanced stereo input jack, not an assertion of a specific maximum input voltage. The microphone output is DC-biased and may swing widely; do not connect direct. Verify input jack pinout, mic-bias disabled, input voltage/impedance, and measured AC amplitude against the exact Bela board specification before connecting. Start at minimum mic gain; adjust without clipping.
- Use the **unbalanced stereo headphone/monitor jack** on Bela as a low-level analog feed, not its differential line-out header. Left/tip → PAM8302 A+, sleeve → A- and signal ground; leave right/ring unconnected at the amplifier. Reduce Bela output and amplifier trim to minimum before enabling. No human wears headphones or uses the headphone jack for listening in this experiment.
- Supply PAM8302 with regulated 5 V via a physical inline power switch (reachable at all times). Common signal ground as appropriate; do not connect separate positive power rails. PAM8302 speaker + and − connect **only** to the 8 Ω speaker, never to ground, a scope ground clip, or another amplifier. It has a bridge-tied output.
- Connect no speaker until input monitoring and electrical checks pass. Keep physical amplifier switch off by default. Confirm no audible clipping, squeal, feedback or unexpected output; switch off immediately if any occurs. Validate measurement levels, output limits and watchdog before allowing any control output.

## Staged acceptance tests
1. Record both microphones and check polarity, DC offset, clipping and interference; confirm one input is not a copy of the other. Controller output is muted. The supplied capture-only example is a starter, not validated on a Bela.
2. Use Bela's built-in electrical loopback tester with the speaker disconnected. Record sample rate, buffer size, electrical round trip and any jitter. Then measure actual acoustic primary path and secondary path using low-level supervised test signals, including amplifier, loudspeaker and error microphone. Do not connect a grounded oscilloscope probe to the bridge-tied speaker output.
3. Verify causality margin: measured source-to-error lead minus measured complete secondary signal-to-error delay must be positive with margin over timing jitter. If it is not, stop and change geometry or electronics.
4. Establish the unpowered noise floor, then play a modest 200 Hz test tone in the fixed rig. Verify the correction speaker can reproduce it. No wearable testing. Use a calibrated meter at a fixed dummy-ear position; stop on instability, clipping or unexpected sound.
5. Only after engineering review develop a bounded FxLMS controller with physical mute, watchdog, fixed conservative output ceiling, divergence/clipping detection, fail-silent boot and validation. There is no such controller firmware in this revision.
6. Compare repeated identical recorded snore excerpts ANC off/on/off (same source volume, mic gain, geometry, capture length, no AGC or normalization). Save matched RMS/Leq measurements using the same weighting and band. First target: median ≥ 5 dB reduction across at least 3 paired runs in 150–500 Hz, with all runs reducing noise, no clipping or obvious amplification outside that band, and noise floor sufficiently below both measurements. Also report full-band change. These are provisional engineering targets, not safety or performance certifications.
7. Repeat with different snores, slightly moved dummy ear, and shortened distance. A failed test is evidence, not a reason to raise volume. No testing on humans until independently reviewed, validated and designed for safe use.

## Sources and compatibility checks
- Bela Gem Stereo: https://uk.shop.bela.io/products/bela-gem-stereo
- Bela platform and typical latency: https://bela.io/gem
- Bela electrical loopback: https://learn.bela.io/tutorials/c-plus-plus-for-real-time-audio-programming/latency/
- Bela board schematics: https://github.com/BelaPlatform/bela-hardware
- Microphones: https://learn.adafruit.com/adafruit-microphone-amplifier-breakout and https://thepihut.com/products/adafruit-electret-microphone-amplifier-max4466-with-adjustable-gain
- Amplifier pinouts: https://learn.adafruit.com/adafruit-pam8302-mono-2-5w-class-d-audio-amplifier/pinouts
- Speaker: https://www.visaton.de/en/products/drivers/fullrange-systems/frs-8-8-ohm
- Speaker price: https://impactaudio.co.uk/products/visaton-frs-8-8-ohm-8cm-3-3ins-hifi-full-range-driver
- Snore-specific research: https://doi.org/10.1109/JAS.2019.1911339
