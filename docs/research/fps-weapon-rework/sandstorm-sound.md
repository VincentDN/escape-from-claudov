# "Insurgency: Sandstorm" reload sound reference (C35)

Owner, 7 Dec 2026: "exceptional sound work". Source: YouTube `CvH-RMfyrxE`, "Satisfying Reload Animations & Sounds [4K]" by VIK7ORIO
(2021), 260 s, 1080p60. Reference only: no footage, frames or audio are in this repo.

Method (7 Dec 2026): downloaded and analysed on the owner's PC with ffmpeg only, **nothing was played** (owner rule: audio muted).
Loudness with `ebur128`, levels with `astats`, stereo with mid/side through `pan`, gaps with `silencedetect`, onsets from a 5 ms RMS
envelope (a rise of 10 dB or more over the previous 40 ms, above −38 dBFS), spectrograms with `showspectrumpic`, and every event
labelled by looking at frames at its time. Logs, sheets and spectrograms stay on the owner's PC in
`D:\SynologyDrive\Downloads-Temp\claudov-weapon-refs\analysis\`.

**Caveats.**
1. It is a **multi-game compilation**, not pure Sandstorm. Group A (cloudy range, olive sleeves, dark padded gloves: M82A1 CQ, M1
   Garand, Mosin-Nagant, M240B, PKM, M4A1, AK-74, G3A3, L106A1, M870) is most likely Sandstorm; the WW1-era, futuristic and skin
   segments come from other games. The game per segment was not verified. Timing and level patterns are the same across the clip.
2. The audio went through the uploader's edit and YouTube's lossy codec: use **relative** levels and timing, not absolute LUFS.
3. **No gunshots** in the clip; the loudest moments are bolt slams, a feed-cover slam and the Garand clip ping. Gunshot work needs
   another reference.
4. For **glove detail**, group A's gloves (padded knuckles, separate fingers, textured cuff and olive sleeve) are a better visual
   target than Ravenfield's mittens.

## 1. Loudness

Whole clip: integrated −21.9 LUFS, LRA 9.7, true peak +0.1, short-term max −17.8, momentary max −11.7, crest (peak minus RMS) 29 dB,
side 15.4 dB below mid. Group A segments: −18 to −25 LUFS integrated, true peaks −0.0 to −4.3, crest 26–31 dB, side 14–19 dB under
mid. A continuous ambient bed sits between about −45 and −35 dBFS under everything (only 7 gaps below −45 dB in 260 s), so handling
is never set against true silence.

## 2. Event timing, sound against picture (group A)

Levels are 5 ms RMS peaks (dBFS); decay is the time to fall 20 dB.

**AK-74 (145–150 s)**

| t (s) | Level | Decay | Picture | Sound |
|---|---|---|---|---|
| 146.08 | −17 | 0.12 | gun rolls, magazine toward camera | release paddle and rock-out |
| 146.17–146.27 | −19 | ~0.15 | magazine leaves | **magazine out**: 450 Hz–19 kHz burst, resonances 1.0–1.8 kHz, 20–60 Hz thump |
| 146.43 | −37 | long | | scrape |
| 146.61 | −23 | 0.02 | magazine gone | click |
| 146.86 | −37 | long | hand off-screen | pouch, cloth |
| 147.53 | −19 | 0.02 | new magazine at the well | front-lug hook-in click |
| 147.75 | −18 | 0.07 | rock back | **magazine lock**: broadband, 0.85–1.1 kHz resonance, 20–40 Hz thump, ~120 ms |
| 148.46 | −33 | 0.1 | hand travels over the top | hand and cloth |
| 148.98–149.09 | −17/−13 | 0.04–0.08 | charging handle back | **bolt back**: ~200 ms broadband, 0.9–1.8 kHz |
| 149.34 | −13 | 0.07 | handle released, gun drops to idle | **bolt slam**: broadband, strong 20–60 Hz thump, ~11 kHz ring for ~100 ms |

Pull-to-release gap about 0.35 s.

**M4A1 (139–145 s):** release click 139.63 (−23) → magazine scrape 139.90 (−32) → magazine out and body knock 140.02–140.13
(−16/−13) → small ticks → quiet fetch → magazine insert 142.07 (−14) → seat taps 142.18 and 142.28 (−18, −20) → handling →
bolt-release slap and bolt home 143.85 (−17) → rustle 144.4–144.6 (−32/−34, 0.4–0.5 s).

**M1 Garand (10–16 s):** op-rod pull and clip ejection 11.69–11.79 (−16/−12); **clip ping** 11.85–12.40, inharmonic partials at about
2.35 kHz (strongest, 0.55 s) and 3.9, 4.9, 5.4, 6.2, 6.8, 7.4, 8.4, 9.4, 10.9 and 12–13 kHz, each fading in 0.2–0.5 s (the only
long metallic ring in the clip); clatter; clip in 13.75 (−28); seat clicks 14.66–14.79 (−20); **bolt slam** 15.43 (−12 RMS, sample
peak −0.2 dBFS, decays in 0.03 s).

**M870 (207–218 s):** action open 207.61–207.75 (−18/−14, ~150 ms); shell into port 208.86; action close 209.62–209.72 (−17/−14);
then eight tube loads at **0.95 s ±0.05** spacing, each −22 dB ±1, a **double hit** 40–60 ms apart (shell over the lifter, follower
click), 600 Hz–19 kHz peaking at 1.7–2 kHz with a light 20–60 Hz thump, decay 0.03–0.10 s, plus a quieter tick (−30 to −36) 0.2–0.3 s
later.

**M240B (116–127 s):** feed cover open 117.19 (−11, one loud clack); cover at its stop and belt 118.75/118.94; box detached; new box
contact 120.86; latch clicks 121.65–121.86; **belt-link rattle** 122.43–122.85, a stream of small ticks (−26 to −28) over 0.4 s;
**cover slam** 123.42 (−10, loudest in the segment); charging handle back then forward 125.52–126.45.

## 3. Layers

| Layer | Frequencies | Length | Level (5 ms RMS) | Where |
|---|---|---|---|---|
| transient click | broadband 600 Hz–19 kHz, energy 0.8–2.5 kHz | 5–20 ms | −25 to −15 | every contact |
| body thump | 20–60 Hz (some to 150 Hz) | 40–80 ms | adds 5–10 dB of low end | **only heavy finishing actions**: magazine lock, bolt slam, cover slam, shotgun action |
| metal body | resonances 0.8–1.1 and 1.3–2.0 kHz | 60–150 ms | main part of loud events | magazine in and out, bolt back, shells |
| metallic ring | tonal: ~11 kHz on the AK bolt (0.1 s); 2.35 kHz and partials on the Garand ping (0.2–0.55 s) | 0.1–0.55 s | low but tonal | rare signature moments |
| scrape | short rising sweep ~0.8 → 1.8 kHz | 50–100 ms | ~−30 | magazine sliding past the well |
| cloth and handling | soft broadband 300 Hz–6 kHz | 0.2–1.5 s | −30 to −38 (median −33) | between actions, hand travel |
| room tail | none on actions: loud events fall 20 dB in a median **55 ms** (90th percentile 0.24 s) | | | actions are bone-dry |
| ambient bed | 20–200 Hz rumble and faint hiss to ~6 kHz | continuous | −45 to −35 | mostly in the side channel |

Stereo: at a handling event (AK magazine out) mid is −19.0 dBFS and side above 300 Hz −52.5 dBFS: **the weapon is mono and centred
(~33 dB mid/side gap)**, while the side channel carries most of the low ambient bed, so the world is wide and the gun is close.
Possible ducking of the bed at the loudest events (dips on the side spectrogram), not confirmed by the RMS numbers.

Close-miking: clicks reach 19 kHz (the codec limit), no pre-delay or room build-up, contact-mic-fast decays.

Dynamic range inside a reload: loud actions median −18.8 dBFS RMS (up to −10; sample peaks median −8.7, up to −0.2); handling
median −32.7; bed −35 to −45. About **14 dB from rustle to a typical action, 22 dB to the biggest slam**.

## 4. What makes it exceptional

1. **Frame-exact sync:** every visible contact has its own sound within one 5 ms frame of the picture. Hand travel is never silent:
   a low rustle (−33 dB) fills it.
2. **Each action is 2–4 micro-events**, not one sample: release click → body knock → scrape → settle tick; hook-in and lock are
   separate (AK 147.53 / 147.75); shell inserts are double hits; spacing inside an action 40–250 ms.
3. **Low end is a reward:** the 20–60 Hz thump is only on finishing actions (lock, slam, seat), so setup moves sound light and
   completion moves heavy.
4. **Rhythm and consistency:** repeated actions keep a metronomic tempo and level (shells every 0.95 s at −22 dB ±1); small variety in
   tail ticks keeps them from sounding looped.
5. **Signature resonances per gun** (AK 1.0–1.8 kHz rattle, M870 1.7–2 kHz, Garand 2.35 kHz ping, AK ~11 kHz bolt ring), with long
   rings used rarely so they stand out.
6. **Dry, mono and close over a wide, quiet bed** 15–25 dB below; no reverb tails smear the transients.
7. **Level ladder:** big slams −0.2 to −3 dBFS peak, typical actions about −9 peak / −19 RMS, handling −33, bed −40; −20 to −25 LUFS
   per weapon.

## 5. Rules for Claudov's weapon sound

- Build each reload action from 2–4 short one-shots: click 5–20 ms, body 60–150 ms with 0.8–2 kHz content, a 20–60 Hz thump only
  on finishing actions, an optional scrape. Fire each on its animation event, 0–10 ms after the visual contact (the C35 animation
  events drive the sound, never a timer).
- Hand travel: a quiet cloth layer about 14 dB under the actions (our C21 rustle work, BD-14, plugs in here).
- Handling stays mono, centred and dry: no reverb, or at most a very short early-reflection send under 100 ms. The world bed stays
  separate and wide, 15–25 dB below (the C21 HDR window, `65-efc-hdr.js`, already ducks the world under loud events).
- Level ladder (5 ms RMS): release and hook-in −22 < seat and lock −18 < bolt or cover slam −12; sub thump on the last two only.
- Repeated actions (shells, belt links): 3–5 variants at ±1 dB on a steady tempo.
- At most one signature tonal ring per weapon, for its key moment (clip ping, bolt ring).
- Gunshots are not covered by this reference; the C21 and C21-G gunfire work stays the base until a gunshot reference is chosen.


## Images for review

Kept in the private project files, not in this public repository (third-party footage; reference only, never ships). Folder:
project files `fps-weapon-rework/sandstorm/`. Each weapon has a silent GIF of the reload (12 fps, 640 px; M870 and M240B cut to
their first 5.5 s) and a labelled phase strip (`-phases.jpg`) whose captions give the clip time, the sound event and its level from
the tables above, so a reviewer can match what the hand does to what you hear. `spectrograms/` holds the spectrogram per weapon
(`spec_ak74_mid_side.jpg` shows the stereo split).

| Weapon | GIF | Phase strip | Spectrogram |
|---|---|---|---|
| AK-74 | `ak74.gif` | `ak74-phases.jpg` | `spectrograms/spec_ak74.jpg`, `spec_ak74_mid_side.jpg` |
| M4A1 | `m4a1.gif` | `m4a1-phases.jpg` | `spectrograms/spec_m4a1.jpg` |
| M1 Garand | `m1-garand.gif` | `m1-garand-phases.jpg` | `spectrograms/spec_garand.jpg` |
| M870 | `m870.gif` | `m870-phases.jpg` | `spectrograms/spec_m870.jpg` |
| M240B | `m240b.gif` | `m240b-phases.jpg` | `spectrograms/spec_m240b.jpg` |
