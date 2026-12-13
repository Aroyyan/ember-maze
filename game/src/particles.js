// Small cell-space particle system for torch embers, key sparks, and the
// finish celebration. Keeping it separate leaves rendering focused on layout.

export function spawnParticle(particles, particle) {
  particles.push({
    x: particle.x,
    y: particle.y,
    vx: particle.vx ?? 0,
    vy: particle.vy ?? 0,
    life: particle.life ?? 700,
    age: 0,
    size: particle.size ?? 0.055,
    color: particle.color ?? '#ffb454',
    gravity: particle.gravity ?? -0.22,
  });
  if (particles.length > 260) particles.splice(0, particles.length - 260);
}

export function spawnTrail(particles, x, y) {
  spawnParticle(particles, {
    x: x + (Math.random() - 0.5) * 0.22,
    y: y + 0.18 + (Math.random() - 0.5) * 0.12,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -0.28 - Math.random() * 0.28,
    life: 520 + Math.random() * 380,
    size: 0.035 + Math.random() * 0.045,
    color: Math.random() > 0.35 ? '#ffb454' : '#ff7a36',
  });
}

export function spawnBurst(particles, x, y, colors, count = 34) {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + Math.random() * 0.24;
    const speed = 0.65 + Math.random() * 1.65;
    spawnParticle(particles, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.35,
      life: 680 + Math.random() * 720,
      size: 0.04 + Math.random() * 0.075,
      color: colors[index % colors.length],
      gravity: 0.72,
    });
  }
}

export function updateParticles(particles, deltaMs) {
  const deltaSeconds = deltaMs / 1000;
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.age += deltaMs;
    particle.x += particle.vx * deltaSeconds;
    particle.y += particle.vy * deltaSeconds;
    particle.vy += particle.gravity * deltaSeconds;
    particle.vx *= 0.985;
    if (particle.age >= particle.life) particles.splice(index, 1);
  }
}

export function drawParticles(context, particles, view) {
  context.save();
  context.globalCompositeOperation = 'lighter';
  for (const particle of particles) {
    const remaining = 1 - particle.age / particle.life;
    context.globalAlpha = Math.max(0, remaining) * 0.9;
    context.fillStyle = particle.color;
    context.shadowColor = particle.color;
    context.shadowBlur = 10;
    context.beginPath();
    context.arc(
      view.x + particle.x * view.cell,
      view.y + particle.y * view.cell,
      Math.max(1.2, particle.size * view.cell * (0.55 + remaining * 0.45)),
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.restore();
}
