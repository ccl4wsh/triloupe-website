const lightbox=document.querySelector('#lightbox');document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>{document.querySelector('#expanded-image').src=button.dataset.image;lightbox.showModal()}));document.querySelector('#close-image').addEventListener('click',()=>lightbox.close());lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});

const panelActions = new Map();
function configureTabs(sectionId, panelIds) {
  const panels = panelIds.map(id => document.getElementById(id));
  const list = document.createElement('div');
  list.className = 'section-tabs';
  list.setAttribute('role', 'tablist');
  const heading = document.querySelector('#' + sectionId + ' > h2');
  list.setAttribute('aria-label', heading.textContent);
  heading.after(list);
  const buttons = panels.map(panel => {
    const button = document.createElement('button');
    button.id = 'tab-' + panel.id;
    button.type = 'button';
    button.textContent = panel.querySelector('h3').textContent;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;
    list.append(button);
    return button;
  });
  function activate(index) {
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      buttons[i].tabIndex = i === index ? 0 : -1;
      buttons[i].setAttribute('aria-selected', String(i === index));
    });
  }
  buttons.forEach((button, i) => {
    panelActions.set(panels[i], () => activate(i));
    button.addEventListener('click', () => {
      const hash = '#' + panels[i].id;
      history.replaceState(null, '', hash);
      navigate(hash, true);
    });
    button.addEventListener('keydown', event => {
      const n = buttons.length;
      const next = {ArrowLeft:(i+n-1)%n, ArrowRight:(i+1)%n, Home:0, End:n-1}[event.key];
      if(next === undefined) return;
      event.preventDefault();
      buttons[next].focus({preventScroll: true});
      buttons[next].click();
    });
  });
  activate(0);
}
configureTabs('methodology', ['problem-formulation','benchmark','progressive-reasoning','self-improvement']);
configureTabs('experiments', ['results','generalization-section','robustness-section','ablation','case']);
function revealHash(hash) {
  const target = document.getElementById(hash.slice(1));
  const panel = target?.closest('[role=tabpanel]');
  if (panel) panelActions.get(panel)();
  return target;
}
const tocLinks = [...document.querySelectorAll('.sidebar a[href^="#"]')];
const tocSections = tocLinks.map(link => document.querySelector(link.hash));
let destination = null;
function updateNav() {
  const current = tocSections.filter(el =>
    el.getClientRects().length && el.getBoundingClientRect().top <= 90
  ).pop();
  const visiblePanel = current?.querySelector('[role="tabpanel"]:not([hidden])');
  const section = destination || visiblePanel || current;
  for (const link of tocLinks) {
    const active = section && link.hash === '#' + section.id;
    link.classList.toggle('active', Boolean(active));
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
function selectDestination(target) {
  destination = tocSections.findLast(el => el.contains(target)) || null;
  updateNav();
}
function navigate(hash, animate) {
  const target = revealHash(hash);
  if (!target) return;
  selectDestination(target);
  const section = target.matches('[role=tabpanel], #methodology, #experiments')
    ? target.closest('#methodology, #experiments') : null;
  const anchor = section ? section.querySelector(':scope > h2') : target;
  const smooth = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  anchor.scrollIntoView({behavior: smooth ? 'smooth' : 'instant', block: 'start'});
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  navigate(link.hash, true);
});
window.addEventListener('hashchange', () => {
  if (location.hash) navigate(location.hash, false);
  else { destination = null; requestAnimationFrame(updateNav); }
});
// Release the click target after smooth scrolling so all later scrolling
// (including dragging the scrollbar) follows the visible tab.
window.addEventListener('scrollend', () => { destination = null; });
function resumeReadingPosition() { destination = null; }
for (const type of ['wheel','touchmove','pointerdown']) {
  window.addEventListener(type, resumeReadingPosition, {passive:true});
}
window.addEventListener('keydown', event => {
  if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) resumeReadingPosition();
});
let pending = false;
window.addEventListener('scroll', () => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; updateNav(); });
}, {passive:true});
window.addEventListener('resize', updateNav);
if (location.hash) navigate(location.hash, false);
else updateNav();
