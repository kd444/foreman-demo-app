'use strict';

const get = id => document.getElementById(id);
const scenes = ['change', 'conflict', 'ruling'];
const steps = document.querySelectorAll('.steps li');
const rulings = {
  bug: {
    label: "It's a bug",
    title: 'The $80 promise stands.',
    text: 'C5 stays open. To clear this bug, the earlier approved test must pass again on the corrected checkout.',
    status: 'Bug · open',
  },
  changed: {
    label: 'The promise changed',
    title: 'The cap replaces one promise.',
    text: 'If reviewer checks pass and the approved test is unchanged, only this version of the C5 promise retires. Foreman records the ruling on both items and attempts to recheck the existing evidence.',
    status: 'Replaced',
  },
};

function show(scene, decision) {
  const current = scenes.indexOf(scene);
  const ruling = rulings[decision];
  get('picked').textContent = ruling ? 'Simulation · ' + ruling.label : '';
  get('ruling-title').textContent = ruling?.title || '';
  get('effect').textContent = ruling?.text || '';
  get('state').textContent = ruling?.status || '';
  get('bill').hidden = current !== 0;
  get('failures').hidden = current === 0;
  scenes.forEach((id, index) => {
    get(id).hidden = index !== current;
    if (index === current) steps[index].setAttribute('aria-current', 'step');
    else steps[index].removeAttribute('aria-current');
  });
  get('evidence').open = false;
  const heading = get(scene + '-title');
  heading.focus({ preventScroll: true });
  const stage = get('stage');
  if (current === 0) window.scrollTo(0, 0);
  else if (stage.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().bottom > innerHeight) {
    stage.scrollIntoView({ block: 'start' });
  }
  if (heading.getBoundingClientRect().bottom > innerHeight) {
    heading.scrollIntoView({ block: 'center' });
  }
}

get('reveal').onclick = get('again').onclick = () => show('conflict');
get('bug').onclick = () => show('ruling', 'bug');
get('changed').onclick = () => show('ruling', 'changed');
get('reset').onclick = () => show('change');
