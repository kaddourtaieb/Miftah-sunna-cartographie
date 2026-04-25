/* Cartographie de la Sunna - Institut Miftah */

/* Toggle expandable sections */
function tog(el) {
  const wasOpen = el.classList.contains('open');
  document.querySelectorAll('.block.open').forEach(s => s.classList.remove('open'));
  if (!wasOpen) el.classList.add('open');
}

/* Print: open all sections before printing, restore after */
window.addEventListener('beforeprint', function() {
  document.querySelectorAll('.block').forEach(function(el) {
    el.classList.add('open');
    el.setAttribute('data-was-closed', 'true');
  });
});
window.addEventListener('afterprint', function() {
  document.querySelectorAll('[data-was-closed]').forEach(function(el) {
    el.classList.remove('open');
    el.removeAttribute('data-was-closed');
  });
});

/* Progress bar + Scroll to top */
document.addEventListener('DOMContentLoaded', function() {
  var bar = document.createElement('div');
  bar.className = 'progress-bar';
  document.body.prepend(bar);

  var btn = document.createElement('button');
  btn.className = 'scroll-top';
  btn.innerHTML = '&#8593;';
  btn.title = 'Retour en haut';
  btn.onclick = function() { window.scrollTo({top: 0, behavior: 'smooth'}); };
  document.body.appendChild(btn);

  window.addEventListener('scroll', function() {
    var scrollTop = window.scrollY;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = docHeight > 0 ? (scrollTop / docHeight * 100) + '%' : '0%';
    if (scrollTop > 300) { btn.classList.add('visible'); }
    else { btn.classList.remove('visible'); }
  });
});
