/*
 * Copyright (c) 2026 Josias Matschulat
 * SPDX-License-Identifier: AGPL-3.0-only
 */
const SVG_NS = 'http://www.w3.org/2000/svg';
const GENERIC_TO_CHROMATIC = [0, 2, 4, 5, 7, 9, 11];
const LEFT_NOTE_NAMES = {
  letter: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  solfege: ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']
};
const RIGHT_BLACK_KEYS = [1, 3, 6, 8, 10];

const circleSelection = {
  left: null,
  right: null
};

const uiMode = {
  leftNaming: 'letter',
  rightNeutral: 'note'
};

const accidentalMap = new Map([
    [7, '𝄫𝄫♭'], [8, '𝄫𝄫'], [9, '𝄫♭'], [10, '𝄫'],
    [11, '♭'], [0, '♮'], [1, '♯'], [2, '𝄪'],
    [3, '𝄪♯'], [4, '𝄪𝄪'], [5, '𝄪𝄪♯'], [6, '𝄪𝄪𝄪'],
]);

window.circleSelection = circleSelection;

/** @param {string} tagName @returns {SVGElement} */
function createSvgElement(tagName) {
  return document.createElementNS(SVG_NS, tagName);
}

function ensureRightCenterLabel(rightCircle) {
  if (!rightCircle) {
    return null;
  }

  let label = rightCircle.querySelector('.center-note-label');

  if (!label) {
    label = createSvgElement('text');
    label.setAttribute('class', 'center-note-label');
    label.setAttribute('x', '50');
    label.setAttribute('y', '50');
    label.setAttribute('dy', '0.35em');
    label.textContent = '';
    rightCircle.appendChild(label);
  }

  return label;
}

function getCurrentLeftNoteNames() {
  return LEFT_NOTE_NAMES[uiMode.leftNaming] ?? LEFT_NOTE_NAMES.letter;
}

function getRightWhiteNoteLabels() {
  const labels = new Array(12).fill('');
  const names = getCurrentLeftNoteNames();

  GENERIC_TO_CHROMATIC.forEach((chromaticIndex, genericIndex) => {
    labels[chromaticIndex] = names[genericIndex] ?? '';
  });

  return labels;
}

function getRightNeutralLabels() {
  if (uiMode.rightNeutral === 'note') {
    return getRightWhiteNoteLabels();
  }

  return Array.from({ length: 12 }, (_, index) => String(index));
}

function drawCircle(n, svg, labels = [], blacks = []) {
  if (!svg || n <= 0) {
    return;
  }

  svg.replaceChildren();

  const centerX = 50;
  const centerY = 50;
  const OUTER_PADDING = 4;
  const MIN_NODE_GAP = Math.max(Math.min(7/n*6, 6), 2);
  const sinHalfStep = Math.sin(Math.PI / n);
  const orbitRadius = (50 - OUTER_PADDING + (MIN_NODE_GAP / 2)) / (1 + sinHalfStep);
  const nodeDistance = 2 * orbitRadius * sinHalfStep;
  const nodeRadius = Math.max(0, (nodeDistance - MIN_NODE_GAP) / 2);
  const highlightRadius = nodeRadius * 0.9;

  for (let i = 0; i < n; i += 1) {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
    const x = centerX + orbitRadius * Math.cos(angle);
    const y = centerY + orbitRadius * Math.sin(angle);
    const black = blacks.includes(i);

    const group = createSvgElement('g');
    group.classList.add('note-group');
    if ( black ) group.classList.add('black-key');
    svg.appendChild(group);

    const node = createSvgElement('circle');
    node.classList.add('note-node');
    if ( black ) node.classList.add('black-key');
    node.setAttribute('cx', x.toString());
    node.setAttribute('cy', y.toString());
    node.setAttribute('r', nodeRadius.toString());
    node.setAttribute('value', i);
    group.appendChild(node);

    const highlight = createSvgElement('circle');
    highlight.classList.add('note-highlight');
    highlight.setAttribute('cx', x.toString());
    highlight.setAttribute('cy', y.toString());
    highlight.setAttribute('r', highlightRadius.toString());
    highlight.setAttribute('value', i);
    group.appendChild(highlight);

    const label = createSvgElement('text');
    label.classList.add('note-label');
    if ( black ) label.classList.add('black-key');
    label.setAttribute('x', x.toString());
    label.setAttribute('y', y.toString());
    label.setAttribute('dy', '0.34em');
    label.setAttribute('value', i);
    label.textContent = labels[i] ?? '';
    group.appendChild(label);
  }
}

function getRightCircleLabels(leftSelection) {
  if (leftSelection === null) {
    return getRightNeutralLabels();
  }

  const leftIndex = Number(leftSelection);
  const base = GENERIC_TO_CHROMATIC[leftIndex];

  if (!Number.isInteger(base)) {
    return getRightNeutralLabels();
  }

  const labels = new Array(12).fill('');
  for ( let d = -2; d <= 2; d++ ) {
    const i = (d+12) % 12;
    labels[(base+i)%12] = accidentalMap.get(i);
  }

  return labels;
}

function updateLeftCircleLabels() {
  const leftCircle = document.querySelector('#left-svg');

  if (!leftCircle) {
    return;
  }

  const names = getCurrentLeftNoteNames();
  const leftLabels = leftCircle.querySelectorAll('.note-label');

  leftLabels.forEach((label) => {
    const value = Number(label.getAttribute('value'));
    label.textContent = Number.isInteger(value) && value >= 0 && value < 7 ? names[value] : '';
  });
}

function updateRightCircleLabels() {
  const rightCircle = document.querySelector('#right-svg');

  if (!rightCircle) {
    return;
  }

  const labels = getRightCircleLabels(circleSelection.left);
  const rightLabels = rightCircle.querySelectorAll('.note-label');

  rightLabels.forEach((label) => {
    const value = Number(label.getAttribute('value'));
    label.textContent = Number.isInteger(value) && value >= 0 && value < 12 ? labels[value] : '';
  });
}

function getAccidentalBySelection(leftSelection, rightSelection) {
  const leftIndex = Number(leftSelection);
  const rightIndex = Number(rightSelection);
  const base = GENERIC_TO_CHROMATIC[leftIndex];

  if (!Number.isInteger(base) || !Number.isInteger(rightIndex)) {
    return '';
  }

  const semitoneDelta = (rightIndex - base + 12) % 12;

  return (semitoneDelta === 0) ? '' 
         : accidentalMap.get(semitoneDelta) ?? '';
}

function updateRightCenterLabel() {
  const rightCircle = document.querySelector('#right-svg');
  const centerLabel = ensureRightCenterLabel(rightCircle);

  if (!centerLabel) {
    return;
  }

  const leftSelection = circleSelection.left;
  const rightSelection = circleSelection.right;

  if (leftSelection === null || rightSelection === null) {
    centerLabel.textContent = '';
    return;
  }

  const noteNames = getCurrentLeftNoteNames();
  const baseNote = noteNames[Number(leftSelection)] ?? '';
  const accidental = getAccidentalBySelection(leftSelection, rightSelection);

  centerLabel.textContent = `${baseNote}${accidental}`;
}

function updateSelectionDependentLabels() {
  updateRightCircleLabels();
  updateRightCenterLabel();
}

function updateSwitchButtonLabels() {
  const leftSwitch = document.querySelector('#left-label-switch');
  const rightSwitch = document.querySelector('#right-label-switch');

  if (leftSwitch) {
    leftSwitch.textContent = uiMode.leftNaming === 'letter' ? 'Use Do Re Mi…' : 'Use C D E…';
  }

  if (rightSwitch) {
    rightSwitch.textContent = uiMode.rightNeutral === 'integer' ? 'Use note names' : 'Use integer';
  }
}

function bindModeSwitches() {
  if (document.body.dataset.switchesBound === 'true') {
    return;
  }

  const leftSwitch = document.querySelector('#left-label-switch');
  const rightSwitch = document.querySelector('#right-label-switch');

  if (leftSwitch) {
    leftSwitch.addEventListener('click', () => {
      uiMode.leftNaming = uiMode.leftNaming === 'letter' ? 'solfege' : 'letter';
      updateLeftCircleLabels();
      updateRightCircleLabels();
      updateRightCenterLabel();
      updateSwitchButtonLabels();
    });
  }

  if (rightSwitch) {
    rightSwitch.addEventListener('click', () => {
      uiMode.rightNeutral = uiMode.rightNeutral === 'integer' ? 'note' : 'integer';
      updateRightCircleLabels();
      updateSwitchButtonLabels();
    });
  }

  updateSwitchButtonLabels();
  document.body.dataset.switchesBound = 'true';
}

function clearAllSelections() {
  if ( circleSelection.right === null ) {
    circleSelection.left = null;
    document.querySelectorAll('#left-svg .note-group.is-selected').forEach((group) => {
      group.classList.remove('is-selected');
    });
  }

  circleSelection.right = null;
  document.querySelectorAll('#right-svg .note-group.is-selected').forEach((group) => {
    group.classList.remove('is-selected');
  });


  updateSelectionDependentLabels();
}

function bindGlobalKeyboardShortcuts() {
  if (document.body.dataset.escapeBound === 'true') {
    return;
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clearAllSelections();
    }
  });

  document.body.dataset.escapeBound = 'true';
}

function bindSelection(svg, key, onSelectionChange) {
  if (!svg || svg.dataset.selectionBound === 'true') {
    return;
  }

  svg.addEventListener('click', (event) => {
    const clickedNode = event.target.closest('.note-node');

    if (!clickedNode || !svg.contains(clickedNode)) {
      return;
    }

    const clickedGroup = clickedNode.closest('.note-group');
    const selectedGroup = svg.querySelector('.note-group.is-selected');

    if (clickedGroup && clickedGroup.classList.contains('is-selected')) {
      clickedGroup.classList.remove('is-selected');
      circleSelection[key] = null;
      if (onSelectionChange) {
        onSelectionChange();
      }
      return;
    }

    if (selectedGroup) {
      selectedGroup.classList.remove('is-selected');
    }

    if (clickedGroup) {
      clickedGroup.classList.add('is-selected');
      circleSelection[key] = clickedNode.getAttribute('value');
      if (onSelectionChange) {
        onSelectionChange();
      }
    }
  });

  svg.dataset.selectionBound = 'true';
}

function drawCircles() {
  const leftCircle = document.querySelector('#left-svg');
  const rightCircle = document.querySelector('#right-svg');

  drawCircle(7, leftCircle, getCurrentLeftNoteNames());
  drawCircle(12, rightCircle, 
    getRightNeutralLabels(),
    RIGHT_BLACK_KEYS);
  ensureRightCenterLabel(rightCircle);

  bindSelection(leftCircle, 'left', updateSelectionDependentLabels);
  bindSelection(rightCircle, 'right', updateSelectionDependentLabels);
  bindGlobalKeyboardShortcuts();
  bindModeSwitches();

  updateLeftCircleLabels();
  updateSelectionDependentLabels();
}

drawCircles();
