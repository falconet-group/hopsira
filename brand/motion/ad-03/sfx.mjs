// Writes the sound cue sheet for one language from the same voice-over cues the picture uses (copy.js).
// Usage (from D:/hopsira/brand/motion/ad-03): node sfx.mjs <lang> <video-with-voice.mp4>   -> sfx-cues-<lang>.json
// Then: python <real-sfx>/scripts/mix.py sfx-cues-<lang>.json --out <final.mp4> --voice-safe --voice-depth light --no-loudnorm
import fs from 'node:fs';
const [lang, video] = process.argv.slice(2);
const C = new Function(fs.readFileSync('copy.js', 'utf8') + '; return COPY')()[lang].cue;
const A = 'D:/hopsira/brand/motion/ad-01/sfx_clips/', B = 'D:/hopsira/brand/motion/sfx_clips/';
const cues = [], FLIP = C.meet2 + 1.0;
const add = (t, label, file, role, gain_db, x = {}) => cues.push({ t: +t.toFixed(2), label, file: (file.startsWith('@') ? B + file.slice(1) : A + file) + '.wav', role, gain_db, ...x });
const whoosh = (t, label, f, g, x = {}) => add(t, label, f, 'whoosh', g, { anchor: 'start', ...x });
[0.5, 1.15, 1.75].forEach((t, i) => add(t, 'question bubble ' + (i + 1), '@pop_1', 'pop', -11, { pitch: i * 2 }));
add(C.q2, 'the big question', '@pop_2', 'pop', -6); whoosh(C.q2, 'cut to the barista', 'whoosh_air', -12);
whoosh(C.let - 0.1, 'bubbles leave, cut to her table', 'whoosh_swing', -8);
whoosh(C.meet, 'navy opens', 'whoosh_swipe', -7); whoosh(C.meet + 0.15, 'logo writes on', '@stroke_a', -6, { fit_dur: 0.45 });
add(C.meet + 0.45, 'dot under the h', '@pop_1', 'pop', -9); add(C.meet + 0.5, 'buzzer pops in', 'bubble', 'pop', -10);
add(C.meet2, 'buzzer shakes', 'vibrate_short', 'hit', -13);
whoosh(FLIP - 0.16, 'buzzer turns into the phone', 'whoosh_swing', -9, { pitch: 3 });
add(FLIP + 0.2, 'phone rings', 'ding', 'chime', -12); add(FLIP + 0.2, 'phone buzz', 'vibrate_short', 'hit', -13); add(FLIP + 1.15, 'phone buzz again', 'vibrate_short', 'hit', -15);
whoosh(C.print, 'orange opens, printer drops in', 'whoosh_air', -9);
for (let i = 0; i < 7; i++) whoosh(C.print + 0.3 + i * 0.2, 'printer feeds', 'paper_slide', -11, { max_dur: 0.17, pitch: i % 2 ? 1 : 0 });
whoosh(C.print + 0.7, 'counter screen rises', 'whoosh_swipe', -12);
whoosh(C.lands + 0.12, 'number flies to the list', 'whoosh_swing', -11, { pitch: 4 });
add(C.lands + 0.5, 'order lands', 'glass_ding', 'chime', -9); add(C.lands + 0.5, 'order lands', '@pop_1', 'pop', -8);
add(C.nobody + 0.1, 'tick: nothing typed', 'ding', 'chime', -11, { pitch: 3 });
whoosh(C.scan, 'paper opens', 'whoosh_air', -9); add(C.scan + 0.05, 'QR stand pops', '@pop_2', 'pop', -9);
add(C.enters - 0.5, 'code read', 'glass_ding', 'chime', -11, { pitch: 5 }); whoosh(C.enters - 0.2, 'number page slides in', 'whoosh_swipe', -11);
add(C.enters + 0.3, '4', 'key', 'click', -6); add(C.enters + 0.55, '2', 'key', 'click', -6, { pitch: 1 });
add(C.sits - 0.12, 'tap Track', 'key_enter', 'click', -6); whoosh(C.sits - 0.12, 'waiting page slides in', 'whoosh_swipe', -11);
add(C.games, 'tap the games card', 'click', 'click', -6); whoosh(C.games, 'games page slides in', 'whoosh_swipe', -11, { pitch: 2 });
whoosh(C.games + 0.3, 'list scrolls', 'paper_slide', -10, { max_dur: 0.5 });
add(C.wait, 'wait time outlined', 'tick', 'click', -6); whoosh(C.wait - 0.1, 'zoom to the wait time', 'whoosh_air', -13);
if (lang === 'tr') { whoosh(C.wait + 1.2, 'game slides in', 'whoosh_swipe', -11, { pitch: -2 }); add(C.wait + 1.8, 'dice', 'tick', 'click', -8); add(C.wait + 2.1, 'piece steps', 'tick', 'click', -9, { pitch: 2 }); }
whoosh(C.up, 'counter screen drops in', 'whoosh_air', -10);
add(C.taps + 0.55, 'cashier taps Ready', 'key_enter', 'click', -4); add(C.taps + 0.55, 'Ready', 'glass_ding', 'chime', -12);
whoosh(C.phone - 0.1, 'phone comes forward', 'whoosh_swing', -9);
add(C.rings, 'phone rings', 'ding', 'chime', -6); add(C.rings, 'phone buzz', 'vibrate_short', 'hit', -8);
add(C.rings + 0.85, 'phone rings again', 'ding', 'chime', -9, { pitch: 2 }); add(C.rings + 0.85, 'phone buzz again', 'vibrate_short', 'hit', -10);
whoosh(C.after + 0.9, 'thank-you page, orange opens', 'whoosh_swipe', -9);
[0, 2, 4, 5, 7].forEach((p, i) => add(C.after + 1.75 + i * 0.09, 'star ' + (i + 1), '@pop_1', 'pop', -9, { pitch: p }));
add(C.after + 2.75, 'tap the review button', 'click', 'click', -6);
[C.no1, C.no2, C.no3].forEach((t, i) => { whoosh(t, 'no ' + (i + 1), 'whoosh_swing', -7, { pitch: i * 2 - 2 }); add(t + 0.3, 'cross lands', 'key_enter', 'click', -5, { pitch: -4 }); add(t + 0.3, 'cross lands', '@pop_2', 'pop', -8); });
whoosh(C.relaxed, 'paper opens', 'whoosh_air', -9);
whoosh(C.thats, 'logo writes on', '@stroke_a', -5, { fit_dur: 0.45 }); add(C.thats + 0.3, 'dot under the h', '@pop_1', 'pop', -8);
add(C.thats + 0.5, 'logo done', '@kalimba_c5', 'chime', -8, { layers: [{ dt: 0, file: B + 'sansula_f4.wav', role: 'chime', gain_db: -12 }] });
add(C.thats + 0.65, 'call to action', 'tick', 'click', -10); add(C.thats + 0.9, 'handle', 'tick', 'click', -10, { pitch: 2 });
cues.sort((a, b) => a.t - b.t);
fs.writeFileSync(`sfx-cues-${lang}.json`, JSON.stringify({ video, keep_audio: 'yes', cues }, null, 1));
console.log(lang, cues.length, 'cues');
