import React, { useEffect, useRef } from 'react';

const InteractiveBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let particlesArray = [];
    
    // Mouse interaction object
    const mouse = {
      x: null,
      y: null,
      radius: 150 // Connection radius
    };

    class Particle {
      constructor(x, y, directionX, directionY, size, color) {
        this.x = x;
        this.y = y;
        this.directionX = directionX;
        this.directionY = directionY;
        this.size = size;
        this.baseSize = size;
        this.color = color;
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.fill();
      }

      update() {
        // Bounce off edges
        if (this.x > canvas.width || this.x < 0) {
          this.directionX = -this.directionX;
        }
        if (this.y > canvas.height || this.y < 0) {
          this.directionY = -this.directionY;
        }

        // Check collision detection - mouse position / particle position
        if (mouse.x !== null && mouse.y !== null) {
          let dx = mouse.x - this.x;
          let dy = mouse.y - this.y;
          let distance = Math.sqrt(dx * dx + dy * dy);
          
          // Interactive effect: expand dots slightly when mouse is near
          if (distance < mouse.radius) {
            if (this.size < this.baseSize * 2.5) {
              this.size += 0.2;
            }
          } else if (this.size > this.baseSize) {
            this.size -= 0.1;
          }
        } else if (this.size > this.baseSize) {
          this.size -= 0.1;
        }

        // Move particle
        this.x += this.directionX;
        this.y += this.directionY;

        this.draw();
      }
    }

    // Initialize particle array
    const init = () => {
      particlesArray = [];
      let numberOfParticles = (canvas.height * canvas.width) / 10000;
      
      for (let i = 0; i < numberOfParticles; i++) {
        let size = (Math.random() * 1.5) + 1;
        let x = (Math.random() * ((canvas.width - size * 2) - (size * 2)) + size * 2);
        let y = (Math.random() * ((canvas.height - size * 2) - (size * 2)) + size * 2);
        let directionX = (Math.random() * 1) - 0.5;
        let directionY = (Math.random() * 1) - 0.5;
        
        // Exact original colors: rgba(170, 170, 170, 0.4) for light mode, slightly lighter for dark mode
        const isDark = document.body.classList.contains('dark');
        let color = isDark ? 'rgba(255, 255, 255, 0.4)' : 'rgba(170, 170, 170, 0.4)';

        particlesArray.push(new Particle(x, y, directionX, directionY, size, color));
      }
    };

    // Dynamic resizing
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      init();
    };
    resizeCanvas();

    const handleMouseMove = (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseout', handleMouseLeave);
    window.addEventListener('resize', resizeCanvas);

    // Check if particles are close enough to draw lines between them and the mouse
    const connect = () => {
      if (mouse.x === null || mouse.y === null) return;
      let opacityValue = 1;
      for (let a = 0; a < particlesArray.length; a++) {
        for (let b = a; b < particlesArray.length; b++) {
          let distance = ((particlesArray[a].x - particlesArray[b].x) * (particlesArray[a].x - particlesArray[b].x))
                       + ((particlesArray[a].y - particlesArray[b].y) * (particlesArray[a].y - particlesArray[b].y));
          
          if (distance < (canvas.width / 12) * (canvas.height / 12)) {
            let mouseDistance = Math.sqrt(
              Math.pow(mouse.x - particlesArray[a].x, 2) + 
              Math.pow(mouse.y - particlesArray[a].y, 2)
            );

            if (mouseDistance < mouse.radius) {
              opacityValue = 1 - (distance / 20000); // Fade out lines as they get longer
              const isDark = document.body.classList.contains('dark');
              // Original stroke style uses opacityValue directly!
              ctx.strokeStyle = isDark ? `rgba(200, 200, 200, ${opacityValue})` : `rgba(50, 50, 50, ${opacityValue})`; 
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(particlesArray[a].x, particlesArray[a].y);
              ctx.lineTo(particlesArray[b].x, particlesArray[b].y);
              ctx.stroke();
            }
          }
        }
      }
    };

    // Animation Loop
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
      }
      connect();
    };

    // Run
    init();
    animate();

    // Listen to theme adjustments dynamically
    const observer = new MutationObserver(() => {
      init(); // Reinitialize with updated dot colors
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseout', handleMouseLeave);
      window.removeEventListener('resize', resizeCanvas);
      observer.disconnect();
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none', // Allow clicking/interacting with dashboard elements
      }}
    />
  );
};

export default InteractiveBackground;
