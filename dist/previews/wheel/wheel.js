'use strict';

const assetBase = new URL('./', document.currentScript.src);
const asset = name => new URL(name, assetBase);
const spin = document.querySelector('#spin');
const centre = document.querySelector('#centre');
const mute = document.querySelector('#mute');
const state = document.querySelector('#state');
const instrument = document.querySelector('#instrument');
const world = document.querySelector('#world');
const wheelArtwork = world.querySelector('img');
const clicker = document.querySelector('#clicker');
const result = document.querySelector('#guidance-result');
const resultTitle = document.querySelector('#result-title');
const viewCard = document.querySelector('#view-card');
const dialog = document.querySelector('#tarot-card');
const flip = dialog.querySelector('.card-turn');
const front = dialog.querySelector('.card-front');
const back = dialog.querySelector('.card-back');
const scroll = back.querySelector('img');
const cardLoading = dialog.querySelector('.card-loading');
const cardError = dialog.querySelector('.card-error');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const step = 15;
const clicks = [.05, .13, .21, .299, .394, .474, .564, .644, .723, .813, .903, .988, 1.073, 1.157, 1.232, 1.322, 1.447, 1.596, 1.766, 1.931, 2.125, 2.33];
const fastClicks = clicks.filter(time => time < 1.2);
const timeline = [...fastClicks, ...fastClicks.map(time => time + 1.2), ...fastClicks.map(time => time + 2.4), ...clicks.filter(time => time >= 1.2).map(time => time + 2.4)];
const duration = 4.85;
const marks = [0, ...timeline, duration];
let deck = [];
let drawBag = [];
let angle = 0;
let running = false;
let muted = true;
let drag;
let frame;
let audio;
let sound;
let playback;
let gain;
let currentCard;

async function prepareAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audio ||= new AudioContext();
    await audio.resume();
    if (sound) return;
    const response = await fetch(asset('wheel-click.mp3'));
    if (!response.ok) return;
    const raw = await audio.decodeAudioData(await response.arrayBuffer());
    const start = Math.round(raw.sampleRate * 1.2);
    const track = audio.createBuffer(raw.numberOfChannels, raw.length + start * 2, raw.sampleRate);
    for (let channel = 0; channel < raw.numberOfChannels; channel++) {
      const original = raw.getChannelData(channel);
      const output = track.getChannelData(channel);
      for (let repeat = 0; repeat < 3; repeat++) output.set(original.subarray(0, start), repeat * start);
      output.set(original.subarray(start), start * 3);
    }
    sound = track;
  } catch {
    // The visual spin is independent of audio and can continue in silence.
  }
}

function tick() {
  clicker.getAnimations().forEach(animation => animation.cancel());
  clicker.animate(
    [{ transform: 'rotate(-15deg)' }, { transform: 'rotate(5deg)', offset: .7 }, { transform: 'rotate(0)' }],
    { duration: 90, easing: 'ease-out' }
  );
}

function rotate(value) {
  angle = value;
  wheelArtwork.style.transform = `rotate(${angle}deg)`;
}

function setFlip(flipped) {
  dialog.classList.toggle('flipped', flipped);
  flip.setAttribute('aria-pressed', String(flipped));
  flip.setAttribute('aria-label', flipped ? 'Show card artwork' : 'Flip card to read its message');
  front.setAttribute('aria-hidden', String(flipped));
  back.setAttribute('aria-hidden', String(!flipped));
}

function loadCardArtwork(image, file) {
  if (!file) {
    image.removeAttribute('src');
    return Promise.resolve(false);
  }
  image.src = asset(file);
  return image.decode().then(() => true, () => false);
}

function selectCard(card) {
  currentCard = card;
  const title = `${card.number} · ${card.title}`;
  resultTitle.textContent = title;
  dialog.setAttribute('aria-label', title);
  front.alt = title;
  front.hidden = true;
  cardLoading.hidden = false;
  cardError.hidden = true;
  flip.disabled = true;
  dialog.classList.toggle('scroll-card', Boolean(card.scroll));
  scroll.alt = card.message || (card.scroll ? `Message for ${card.title}` : '');
  setFlip(false);

  const artwork = loadCardArtwork(front, card.src);
  const message = loadCardArtwork(scroll, card.scroll);
  artwork.then(ready => {
    if (currentCard !== card) return;
    cardLoading.hidden = true;
    front.hidden = !ready;
    if (!ready) {
      cardError.textContent = `Artwork for ${card.title} could not load. Close and reopen the card to retry.`;
      cardError.hidden = false;
    }
  });
  Promise.all([artwork, message]).then(([artReady, messageReady]) => {
    if (currentCard !== card) return;
    flip.disabled = !artReady || !messageReady;
    if (artReady && card.scroll && !messageReady) {
      cardError.textContent = 'The scroll could not load. Close and reopen the card to retry.';
      cardError.hidden = false;
    }
  });
}

function openCard() {
  if (!currentCard || dialog.open) return;
  if (!cardError.hidden) selectCard(currentCard);
  dialog.showModal();
}

function drawCard() {
  if (!drawBag.length) {
    drawBag = deck.slice();
    for (let index = drawBag.length - 1; index > 0; index--) {
      const shuffle = Math.floor(Math.random() * (index + 1));
      [drawBag[index], drawBag[shuffle]] = [drawBag[shuffle], drawBag[index]];
    }
  }
  return drawBag.pop();
}

function setRunning(active) {
  running = active;
  spin.disabled = centre.disabled = active || !deck.length;
}

function finish(target) {
  rotate(target % 360);
  setRunning(false);
  state.textContent = 'Card drawn';
  result.hidden = false;
  viewCard.focus({ preventScroll: true });
  openCard();
}

function launch(direction = 1) {
  if (!deck.length || running || drag || dialog.open) return;
  setRunning(true);
  result.hidden = true;
  selectCard(drawCard());
  const start = angle;
  const target = start + direction * step * (timeline.length + .5);
  if (reducedMotion.matches) {
    finish(target);
    return;
  }
  if (!muted && sound && audio.state === 'running') {
    playback = audio.createBufferSource();
    gain = audio.createGain();
    gain.gain.value = .7;
    playback.buffer = sound;
    playback.connect(gain).connect(audio.destination);
    playback.addEventListener('ended', () => { playback = gain = null; }, { once: true });
    playback.start();
  }
  state.textContent = 'Turning';
  const began = performance.now();
  let clickCount = 0;
  function advance(now) {
    const elapsed = (now - began) / 1000;
    if (elapsed >= duration) {
      finish(target);
      return;
    }
    const previous = clickCount;
    while (clickCount < timeline.length && elapsed >= timeline[clickCount]) clickCount++;
    if (clickCount !== previous) tick();
    const phase = (elapsed - marks[clickCount]) / (marks[clickCount + 1] - marks[clickCount]);
    const progress = clickCount === timeline.length ? phase * (2 - phase) : phase;
    const turns = clickCount + progress * (clickCount === timeline.length ? .5 : 1);
    rotate(start + direction * step * turns);
    frame = requestAnimationFrame(advance);
  }
  frame = requestAnimationFrame(advance);
}

function pointerAngle(event) {
  const rect = instrument.getBoundingClientRect();
  return Math.atan2(event.clientY - (rect.top + rect.height * .4785), event.clientX - (rect.left + rect.width * .498)) * 180 / Math.PI;
}

world.addEventListener('pointerdown', event => {
  if (running || !deck.length || dialog.open || drag || event.button !== 0) return;
  world.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, previous: pointerAngle(event), direction: 1 };
});
world.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  const position = pointerAngle(event);
  const delta = ((position - drag.previous + 540) % 360) - 180;
  if (Math.abs(delta) > 1) drag.direction = Math.sign(delta);
  drag.previous = position;
  rotate(angle + delta);
});
world.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return;
  const { direction } = drag;
  drag = null;
  launch(direction);
});
world.addEventListener('lostpointercapture', event => {
  if (drag?.id === event.pointerId) drag = null;
});

spin.addEventListener('click', () => launch());
centre.addEventListener('click', () => launch());
viewCard.addEventListener('click', openCard);
flip.addEventListener('click', () => setFlip(!dialog.classList.contains('flipped')));
dialog.addEventListener('close', () => setFlip(false));
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
mute.addEventListener('click', () => {
  muted = !muted;
  mute.textContent = muted ? 'Sound off' : 'Sound on';
  mute.setAttribute('aria-pressed', String(muted));
  if (gain) gain.gain.value = muted ? 0 : .7;
  if (!muted) prepareAudio();
});
window.addEventListener('pagehide', () => {
  cancelAnimationFrame(frame);
  if (playback) playback.stop();
  setRunning(false);
  if (deck.length) state.textContent = 'Ready';
});

async function loadDeck() {
  try {
    const response = await fetch(asset('deck.json'));
    if (!response.ok) throw new Error('Deck unavailable');
    deck = await response.json();
    setRunning(false);
    state.textContent = 'Ready';
    const requested = new URLSearchParams(location.search).get('card');
    const card = deck.find(entry => String(entry.number) === requested);
    if (card) {
      selectCard(card);
      result.hidden = false;
      viewCard.focus({ preventScroll: true });
      openCard();
    }
  } catch {
    state.textContent = 'The deck could not load. Refresh the page to try again.';
    state.classList.add('load-error');
  }
}
loadDeck();
