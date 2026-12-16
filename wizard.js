/* Single-step interface for the SnoreStop research lab. */
'use strict';
(() => {
  const screens = Array.from(document.querySelectorAll('[data-step]'));
  const next = $('next'), back = $('back'), dots = $('dots'), settings = $('settings');
  let current = 0, lastReading = '';
  function rememberReading() {
    const reading = $('peak').textContent;
    if (reading && reading !== '—') lastReading = reading;
  }
  function show(step) {
    if (current === 4) { rememberReading(); stopMic(); }
    stopAudio();
    current = Math.min(screens.length - 1, Math.max(0, step));
    screens.forEach((screen, i) => screen.hidden = i !== current);
    back.disabled = current === 0;
    next.hidden = current === screens.length - 1;
    next.textContent = current === 4 ? 'Finish →' : 'Next →';
    $('progress').textContent = 'Step ' + (current + 1) + ' of ' + screens.length;
    dots.replaceChildren(...screens.map((_, i) => {
      const dot = document.createElement('span');
      if (i === current) dot.className = 'active';
      return dot;
    }));
    if (current === 4) emptySpectrum();
    if (current === 5) $('lastReading').textContent = lastReading
      ? 'Last observed peak: ' + lastReading + '. This is a sound measurement, not a cancellation result.'
      : 'The session is finished. You can repeat the demo or measure the snoring again.';
    window.scrollTo(0, 0);
  }
  next.onclick = () => show(current + 1);
  back.onclick = () => show(current - 1);
  $('jumpMeasure').onclick = () => show(3);
  $('startAgain').onclick = () => { lastReading = ''; show(0); };
  $('micStop').addEventListener('click', rememberReading, true);
  $('micStart').addEventListener('click', () => { lastReading = ''; });
  const stop = $('stopAudio');
  new MutationObserver(() => { stop.hidden = stop.disabled; }).observe(stop, { attributes: true, attributeFilter: ['disabled'] });
  $('settingsOpen').onclick = () => {
    if (current === 4) { rememberReading(); stopMic(); }
    stopAudio();
    settings.showModal();
    requestAnimationFrame(wave);
  };
  $('settingsClose').onclick = () => settings.close();
  settings.addEventListener('close', () => { if (current === 4) emptySpectrum(); });
  show(0);
})();