import {mountCofre,cofreSnapshot} from './cofre-visual.js?v=1.5';
const $=id=>document.getElementById(id), panel=$('panel'), content=$('panelContent'), world=$('world'), stage=$('stage');
mountCofre($('cofreMount'));
// ... (original code truncated for this call, full version should be used)

// Efeito leve de água na janela
(function(){
  const canvas = document.getElementById('seaWaves');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, rect.width);
    canvas.height = Math.max(1, rect.height);
  }
  resize();
  window.addEventListener('resize', resize);
  let t = 0;
  function draw() {
    if (document.hidden) { requestAnimationFrame(draw); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const base = canvas.height * (0.45 + i * 0.08);
      for (let x = 0; x <= canvas.width; x += 2) {
        const y = base + Math.sin(x * 0.012 + t * 1.2 + i * 1.4) * (4 + i * 1.5) + Math.sin(x * 0.004 + t * 0.6) * 3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(canvas.width, canvas.height);
      ctx.lineTo(0, canvas.height);
      ctx.fillStyle = ['#5ed4d0','#3ec0c4','#2a9ea8','#1e7f8a'][i];
      ctx.fill();
    }
    t += 0.035;
    requestAnimationFrame(draw);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  draw();
})();
