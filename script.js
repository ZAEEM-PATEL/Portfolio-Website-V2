// Preloader Animation
document.addEventListener('DOMContentLoaded', () => {
  const preloader = document.querySelector('.preloader');
  const progressBar = document.querySelector('.progress');
  const percentage = document.querySelector('.percentage');
  let width = 0;

  const interval = setInterval(() => {
    width += Math.random() * 15;
    if (width >= 100) {
      width = 100;
      clearInterval(interval);
      setTimeout(() => {
        preloader.style.animation = 'fadeOut 1s ease forwards';
        document.body.classList.add('loaded');
        setTimeout(() => preloader.remove(), 1000);
      }, 500);
    }
    progressBar.style.width = width + '%';
    percentage.textContent = `[${Math.floor(width).toString().padStart(3, '0')}%]`;
  }, 200);

  // Matrix Rain Effect
  const canvas = document.getElementById('matrix-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()';
  const fontSize = 14;
  const columns = canvas.width/fontSize;
  const drops = Array(Math.floor(columns)).fill(1);

  function drawMatrix() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2ecc71';
    ctx.font = fontSize + 'px monospace';

    drops.forEach((drop, i) => {
      const text = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(text, i*fontSize, drop*fontSize);
      drops[i] = (drop*fontSize > canvas.height && Math.random() > 0.975) ? 0 : drop + 1;
    });
  }

  // Start matrix after preloader
  setTimeout(() => setInterval(drawMatrix, 50), 1000);

  // Card Animation Observer
  const cards = document.querySelectorAll('.card');
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        const listItems = entry.target.querySelectorAll('li');
        listItems.forEach((item, index) => {
          setTimeout(() => {
            item.style.transitionDelay = `${index * 0.1}s`;
            item.classList.add('visible');
          }, 100);
        });
      }
    });
  }, { threshold: 0.2 });

  cards.forEach(card => cardObserver.observe(card));

  // Footer Animation Observer
  const footer = document.querySelector('footer');
  const footerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animation = 'slideUp 0.8s ease-out forwards';
      }
    });
  }, { threshold: 0.1 });

  footerObserver.observe(footer);

  // Skill Circles Animation
  const skillCircles = document.querySelectorAll('.skill-circle');
  const skillsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const circle = entry.target;
        const percent = circle.dataset.percent;
        circle.style.setProperty('--percent', percent);
        
        let counter = 0;
        const percentElement = circle.querySelector('.skill-percent');
        const interval = setInterval(() => {
          if (counter >= percent) {
            clearInterval(interval);
          }
          percentElement.textContent = counter + "%";
          counter++;
        }, 20);
      }
    });
  }, { threshold: 0.5 });

  skillCircles.forEach(circle => skillsObserver.observe(circle));

  // Window Resize Handler
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
});