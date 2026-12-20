# 0013 · The other side

Unrush asks people to put their phone down, but every exercise still happens on the screen. The other side makes putting the phone down the exercise. Turn the phone face down and the lake rains. Lift it and the lake has cleared. Home offers it as “Put the phone down”.

## Decision

- **Sensing.** While the screen is open and focused, read Core Motion device gravity at 5 Hz. Device motion needs no permission prompt, and no readings are stored or sent. The phone counts as face down after three consecutive readings at or above 0.8 along the screen normal, about 0.6 seconds, and as lifted below 0.5. The gap keeps a phone passing through the threshold or rocking on a soft surface from flipping state (`settle` in `src/domain/other-side.ts`).
- **Screen and lock.** Only while the phone is face down during a rain, disable the idle timer and enable proximity monitoring, so the display turns off against the table and the app stays in the foreground. Lifting, ending, leaving the screen and backgrounding all restore both. So does leaving the phone face down for a minute after a timed rain has signalled its end. There is no background audio mode. If the phone locks or another app takes audio, the rain stops like every other Unrush sound.
- **Length.** Choose 1, 3 or 5 minutes, or Untimed. The default is 3 minutes. Timed rain thins over its last 20 seconds. Untimed rain continues until the phone is lifted.
- **Lifting early is an ending, not a failure.** Every lift shows the same cleared lake and line. Nothing counts minutes, keeps a streak or records how long the phone stayed down.
- **A sign that it's okay to lift.** When a timed rain runs its full length while the phone is face down, the rain bed changes to the quiet after rain, a short chime plays if Sound is on and two soft pulses follow if Gentle haptics is on. The screen then says the rain has stopped and waits for the lift. With neither switch on there is no signal, and the invitation says so before starting.
- **Rain you can feel.** With Gentle haptics on, light impacts fall at irregular intervals of about 0.2 to 1.4 seconds. They become sparser as the rain thins.
- **Sound.** The rain, the after-rain bed and the chime are synthesized in `Score.swift` like the rest of the score. They play only after Sound is switched on for the visit.
- **Set something down first.** An optional thought, with a stone or paper boat, is kept in memory only. It is cleared the moment the rain starts and whenever the app leaves the foreground. It never reaches the repository. With motion allowed, the words drift down and fade on the lake as the rain begins. The ending names where the object went and says nothing was saved.
- **Wet glass.** After a turned-over rain, droplets on the screen run off as the lake clears. Reduce Motion keeps a still lake, with no falling rain and no droplets.
- **Accessible path.** “Begin without turning over” runs the same rain and ending with the screen on. “Let the rain stop” ends it. Exit stays visible in every phase, and VoiceOver hears when the rain starts, stops and clears.
- **Copy.** The lines describe the lake, never the person's feelings. They are in the `otherSide` block of content draft 9 and need the same expert review as the rest of the draft. The block cites E05 as an optional 1, 3 or 5 minute break with no productivity promise. No source tests turning a phone over, rain sounds or haptics, so the app makes no claim about them.

## Consequences

The simulator cannot turn over, so the sensor, proximity, idle timer, haptics and sound need a physical iPhone. Before release, confirm on each supported model that a phone lying face down on a table, a bed and a cushion is detected and clears on lift. Check that the display turns off and the app stays active with the rain and haptics continuing. Check that a lock, call or Control Center interruption stops the rain and restores auto-lock. Measure power use over 5 minutes. Check VoiceOver, the largest text size and Reduce Motion.
