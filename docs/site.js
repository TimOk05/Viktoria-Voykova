const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');

menu.hidden = false;
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') === 'false'));
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    if (getComputedStyle(menu).display !== 'none') menu.focus();
  }
});

const looks = {
  Bridal: {
    title: 'The wedding morning',
    description: 'Soft definition, loose waves or a pinned-up style. Tell Viktoria where you’ll be getting ready and who else needs hair or makeup.',
    link: 'Ask about bridal styling',
    portrait: 'bridal',
    detail: 'hair',
  },
  Occasion: {
    title: 'Something to dress up for',
    description: 'A polished blowout, a half-up style or makeup with a little more definition. Let Viktoria know when you need to be ready and what you’re wearing.',
    link: 'Ask about an occasion',
    portrait: 'occasion',
    detail: 'waves',
  },
  Editorial: {
    title: 'A look for the camera',
    description: 'Strong shapes, a wash of colour or skin that catches the light. Share the brief, shoot location and any references you’re working from.',
    link: 'Discuss a shoot',
    portrait: 'editorial',
    detail: 'natural',
  },
};
const scene = document.querySelector('.scene-image');
const reveal = scene.querySelector('.scene-reveal');
const light = scene.querySelector('.scene-light');
const nextBase = scene.querySelector('.scene-next-base');
const nextPortrait = scene.querySelector('.scene-next-portrait');
const currentBase = scene.querySelector('.scene-base');
const currentPortrait = scene.querySelector('.scene-image-cut img');
const switcher = document.querySelector('.occasion-switch');
const serviceEnquiry = document.querySelector('#service-enquiry');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selectedService = 'Bridal';
let sceneRevision = 0;
let sceneAnimation;
let lightAnimation;

switcher.hidden = false;
function selectService(service) {
  const look = looks[service];
  if (!look || service === selectedService) return;
  selectedService = service;
  const revision = ++sceneRevision;
  sceneAnimation?.cancel();
  lightAnimation?.cancel();
  reveal.hidden = true;
  light.hidden = true;
  for (const button of switcher.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.service === service));
  }
  document.querySelector('#scene-label').textContent = service;
  document.querySelector('#service-name').textContent = look.title;
  document.querySelector('#service-description').textContent = look.description;
  serviceEnquiry.firstChild.textContent = look.link + ' ';
  nextBase.src = 'assets/' + look.detail + '.webp';
  nextPortrait.src = 'assets/' + look.portrait + '.webp';

  const settle = () => {
    if (revision !== sceneRevision) return;
    currentBase.src = nextBase.src;
    currentPortrait.src = nextPortrait.src;
    reveal.hidden = true;
    light.hidden = true;
  };

  Promise.all([nextBase.decode(), nextPortrait.decode()]).then(() => {
    if (revision !== sceneRevision) return;
    if (reducedMotion.matches || !reveal.animate) {
      settle();
      return;
    }
    const cut = [
      { clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' },
      { clipPath: 'polygon(0 0, 26% 0, 3% 100%, 0 100%)', offset: .24 },
      { clipPath: 'polygon(0 0, 82% 0, 57% 100%, 0 100%)', offset: .62 },
      { clipPath: 'polygon(0 0, 128% 0, 100% 100%, 0 100%)' },
    ];
    reveal.hidden = false;
    light.hidden = false;
    sceneAnimation = reveal.animate(cut, { duration: 720, easing: 'cubic-bezier(.39,.02,.22,1)', fill: 'both' });
    lightAnimation = light.animate([
      { transform: 'translateX(-87%)', opacity: 0 },
      { opacity: .8, offset: .25 },
      { transform: 'translateX(42%)', opacity: 0 },
    ], { duration: 700, easing: 'ease-out' });
    sceneAnimation.onfinish = settle;
  }).catch(settle);
}

switcher.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) selectService(button.dataset.service);
});
reducedMotion.addEventListener('change', event => {
  if (event.matches && sceneAnimation?.playState === 'running') sceneAnimation.finish();
});

const form = document.querySelector('#enquiry-form');
const occasion = document.querySelector('#occasion');
const dateField = document.querySelector('#event-date');
const people = document.querySelector('#people');
const draft = document.querySelector('#draft');
const error = document.querySelector('#form-error');
const result = document.querySelector('#enquiry-preview');
const copyStatus = document.querySelector('#copy-status');

form.hidden = false;
function localToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
dateField.min = localToday();

function clearFormFeedback() {
  const invalid = form.querySelector('[aria-invalid]');
  invalid?.removeAttribute('aria-invalid');
  invalid?.removeAttribute('aria-describedby');
  error.hidden = true;
  result.hidden = true;
}
form.addEventListener('input', clearFormFeedback);
serviceEnquiry.addEventListener('click', () => {
  occasion.value = selectedService;
  clearFormFeedback();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  clearFormFeedback();
  dateField.min = localToday();
  const fields = [occasion, dateField, people];
  const messages = ['Choose an occasion.', 'Enter today’s date or a future event date.', 'Enter the number of people as a whole number of at least one.'];
  const firstInvalid = fields.findIndex(field => !field.validity.valid);
  if (firstInvalid !== -1) {
    const field = fields[firstInvalid];
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'form-error');
    error.textContent = messages[firstInvalid];
    error.hidden = false;
    field.focus();
    return;
  }
  const time = document.querySelector('#ready-time').value;
  const place = document.querySelector('#event-place').value.trim();
  const notes = document.querySelector('#notes').value.trim();
  const displayDate = new Intl.DateTimeFormat('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }).format(dateField.valueAsDate);
  draft.value = [
    'Hi Viktoria, I’d like to ask about availability for hair and makeup.',
    'Occasion: ' + occasion.value,
    'Date: ' + displayDate,
    time && 'Ready by: ' + time,
    place && 'Venue or town: ' + place,
    'People: ' + people.value,
    notes && 'Look and references: ' + notes,
    'Thank you!',
  ].filter(Boolean).join('\n');
  copyStatus.textContent = 'Nothing has been sent.';
  result.hidden = false;
  draft.focus();
  draft.setSelectionRange(0, 0);
  draft.scrollTop = 0;
});

document.querySelector('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    copyStatus.textContent = 'Enquiry copied. Nothing has been sent.';
  } catch {
    draft.focus();
    draft.select();
    copyStatus.textContent = 'Your message is selected. Copy it using your device.';
  }
});
