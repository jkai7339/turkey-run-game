// The renderer: every picture in the game is drawn here in code — the turkey,
// the farmer, the farmyard and the kitchen, the HUD and the screens — in one
// flat autumn palette. Nothing is loaded from a file.
import {
  GROUND_Y,
  PALETTE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { FARMER_CHASE, FARMER_LUNGE, FARMER_SEARCH, farmerX } from './farmer.js';
import {
  KIND_CORN,
  KIND_FALLING_KNIFE,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAYBALE,
  KIND_HIDEOUT,
  KIND_KNIFE_RACK,
  KIND_OVEN,
  KIND_POT,
  KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, value, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '700'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function createRenderer(canvas) {
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  const ctx = canvas.getContext('2d');

  function drawSky(world) {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    if (world.zone === 1) {
      gradient.addColorStop(0, '#f7e8c8');
      gradient.addColorStop(1, '#f3d9a4');
    } else {
      gradient.addColorStop(0, PALETTE.skyTop);
      gradient.addColorStop(1, PALETTE.skyBottom);
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 1080, 110, 52, 52);
    ctx.fillStyle = 'rgba(255, 223, 107, 0.35)';
    ellipse(ctx, 1080, 110, 74, 74);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 246, 224, 0.9)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - world.scrollX * 0.12) % 1400 + 1400) % 1400 - 60;
      const cy = 70 + i * 46;
      ellipse(ctx, cx, cy, 52, 20);
      ellipse(ctx, cx + 40, cy + 6, 40, 16);
      ellipse(ctx, cx - 42, cy + 8, 36, 14);
    }
  }

  function drawFarmBackdrop(world) {
    const scroll = world.scrollX;
    // Far hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_WIDTH; x += 40) {
      ctx.lineTo(x, GROUND_Y - 90 - Math.sin((x + scroll * 0.25) * 0.006) * 36);
    }
    ctx.lineTo(VIEW_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Barn, drifting past every ~900 px.
    const barnX = 900 - ((scroll * 0.5) % 1800);
    if (barnX > -260 && barnX < VIEW_WIDTH + 60) {
      ctx.fillStyle = PALETTE.barn;
      ctx.fillRect(barnX, GROUND_Y - 210, 210, 210);
      ctx.fillStyle = PALETTE.barnRoof;
      ctx.beginPath();
      ctx.moveTo(barnX - 14, GROUND_Y - 208);
      ctx.lineTo(barnX + 105, GROUND_Y - 268);
      ctx.lineTo(barnX + 224, GROUND_Y - 208);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(barnX + 80, GROUND_Y - 110, 52, 110);
      ctx.strokeStyle = PALETTE.barnRoof;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(barnX + 80, GROUND_Y - 110);
      ctx.lineTo(barnX + 132, GROUND_Y);
      ctx.moveTo(barnX + 132, GROUND_Y - 110);
      ctx.lineTo(barnX + 80, GROUND_Y);
      ctx.stroke();
    }
    // Near fence posts scrolling by.
    ctx.fillStyle = PALETTE.fence;
    for (let x = -((scroll * 0.9) % 140); x < VIEW_WIDTH; x += 140) {
      ctx.fillRect(x, GROUND_Y - 66, 10, 66);
    }
    ctx.fillRect(0, GROUND_Y - 58, VIEW_WIDTH, 8);
    ctx.fillRect(0, GROUND_Y - 34, VIEW_WIDTH, 8);
    // Ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 10);
    // Scattered autumn leaves.
    ctx.fillStyle = '#d97b2b';
    for (let i = 0; i < 12; i += 1) {
      const lx = ((i * 173 - scroll) % 1400 + 1400) % 1400 - 60;
      ellipse(ctx, lx, GROUND_Y + 34 + (i % 4) * 20, 7, 4);
    }
  }

  function drawKitchenBackdrop(world) {
    const scroll = world.scrollX;
    // Tiled wall.
    ctx.fillStyle = PALETTE.kitchenWall;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);
    ctx.fillStyle = PALETTE.kitchenTile;
    for (let y = 0; y < GROUND_Y; y += 64) {
      for (let x = -((scroll * 0.4) % 64); x < VIEW_WIDTH; x += 64) {
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    // The window the turkey is running toward, and the oven's glow.
    ctx.fillStyle = '#bfe3f2';
    ctx.fillRect(980, 90, 210, 170);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(1080, 90, 10, 170);
    ctx.fillRect(980, 170, 210, 10);
    ctx.fillStyle = '#fff6e0';
    ellipse(ctx, 1030, 130, 26, 26);
    ctx.fillStyle = 'rgba(255, 122, 26, 0.12)';
    ctx.fillRect(0, GROUND_Y - 190, VIEW_WIDTH, 190);
    // Floor.
    ctx.fillStyle = PALETTE.kitchenFloor;
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#e8c184';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 10);
  }

  function drawHaystack(ctx, hideout, kitchen) {
    const x = hideout.x;
    const y = hideout.y;
    if (kitchen) {
      // A pantry crate to duck behind.
      ctx.fillStyle = '#a9743a';
      ctx.fillRect(x, y + 18, 96, 78);
      ctx.fillStyle = '#8a5a2b';
      for (let i = 0; i < 3; i += 1) ctx.fillRect(x, y + 34 + i * 22, 96, 5);
      ctx.fillStyle = '#e8b64c';
      ellipse(ctx, x + 48, y + 16, 34, 12);
    } else {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.quadraticCurveTo(x + 10, y - 6, x + 48, y);
      ctx.quadraticCurveTo(x + 86, y - 6, x + 96, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 14 + i * 16, GROUND_Y - 8);
        ctx.quadraticCurveTo(x + 20 + i * 16, y + 34, x + 26 + i * 15, y + 12);
        ctx.stroke();
      }
    }
    if (!hideout.used) {
      text(ctx, 'H', x + 48, y - 16, 20, PALETTE.cream, 'center');
    }
  }

  function drawObstacle(ctx, obstacle) {
    const x = obstacle.x;
    if (obstacle.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x, obstacle.y, 8, obstacle.height);
      ctx.fillRect(x + 26, obstacle.y, 8, obstacle.height);
      ctx.fillRect(x - 6, obstacle.y + 8, 46, 8);
      ctx.fillRect(x - 6, obstacle.y + 30, 46, 8);
    } else if (obstacle.kind === KIND_HAYBALE) {
      ctx.fillStyle = PALETTE.hay;
      roundRect(ctx, x, obstacle.y, obstacle.width, obstacle.height, 14);
      ctx.fill();
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 8, obstacle.y + 10);
      ctx.lineTo(x + obstacle.width - 8, obstacle.y + 10);
      ctx.moveTo(x + 8, obstacle.y + obstacle.height - 10);
      ctx.lineTo(x + obstacle.width - 8, obstacle.y + obstacle.height - 10);
      ctx.stroke();
    } else if (obstacle.kind === KIND_PUMPKIN) {
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, x + 29, obstacle.y + 22, 30, 20);
      ctx.fillStyle = PALETTE.pumpkinDark;
      ellipse(ctx, x + 29, obstacle.y + 22, 12, 20);
      ctx.fillStyle = '#5e7a2e';
      ctx.fillRect(x + 24, obstacle.y - 8, 8, 12);
    } else if (obstacle.kind === KIND_KNIFE_RACK) {
      // A rack of carving knives hanging low: slide under it.
      ctx.fillStyle = '#6b4420';
      ctx.fillRect(x, obstacle.y, obstacle.width, 10);
      for (let i = 0; i < 2; i += 1) {
        const kx = x + 10 + i * 26;
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(kx, obstacle.y + 10);
        ctx.lineTo(kx + 16, obstacle.y + 10);
        ctx.lineTo(kx + 8, obstacle.y + obstacle.height);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(kx + 2, obstacle.y + 10, 12, 16);
      }
      ctx.fillStyle = PALETTE.danger;
      text(ctx, 'SLIDE!', x + 30, obstacle.y - 18, 18, PALETTE.danger, 'center');
    } else if (obstacle.kind === KIND_OVEN) {
      // The oven: a big box with a glowing door and flames that burst from its top.
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, obstacle.y, obstacle.width, obstacle.height, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenDark;
      roundRect(ctx, x + 12, obstacle.y + 36, obstacle.width - 24, 40, 6);
      ctx.fill();
      if (obstacle.flames > 0) {
        ctx.fillStyle = PALETTE.ovenFire;
        for (let i = 0; i < 3; i += 1) {
          const fx = x + 18 + i * 34;
          ctx.beginPath();
          ctx.moveTo(fx, obstacle.y);
          ctx.quadraticCurveTo(fx + 8, obstacle.y - 34, fx + 16, obstacle.y - 44);
          ctx.quadraticCurveTo(fx + 24, obstacle.y - 30, fx + 32, obstacle.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.ovenFlame;
        ellipse(ctx, x + 50, obstacle.y - 12, 26, 10);
      } else {
        ctx.fillStyle = 'rgba(255, 122, 26, 0.5)';
        ellipse(ctx, x + 50, obstacle.y + 56, 30, 12);
      }
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(x + 12, obstacle.y + 10, obstacle.width - 24, 8);
      text(ctx, 'OVEN', x + obstacle.width / 2, obstacle.y + 26, 14, PALETTE.cream, 'center');
    } else if (obstacle.kind === KIND_POT) {
      ctx.fillStyle = PALETTE.pot;
      roundRect(ctx, x, obstacle.y, obstacle.width, obstacle.height, 10);
      ctx.fill();
      ctx.fillStyle = '#5b6770';
      ellipse(ctx, x + 33, obstacle.y + 6, 34, 8);
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(x + 4, obstacle.y + 16, 8, 8);
      ctx.fillRect(x + obstacle.width - 12, obstacle.y + 16, 8, 8);
    }
  }

  function drawPickup(ctx, pickup, time) {
    const bob = Math.sin(time * 3 + pickup.bob) * 4;
    if (pickup.kind === KIND_CORN) {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(pickup.x + 4, pickup.y + 24 + bob);
      ctx.lineTo(pickup.x + 15, pickup.y + 2 + bob);
      ctx.lineTo(pickup.x + 26, pickup.y + 24 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ellipse(ctx, pickup.x + 15, pickup.y + 12 + bob, 9, 12);
    } else if (pickup.kind === KIND_FEATHER) {
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.moveTo(pickup.x + 17, pickup.y + bob);
      ctx.quadraticCurveTo(pickup.x + 34, pickup.y + 16 + bob, pickup.x + 17, pickup.y + 34 + bob);
      ctx.quadraticCurveTo(pickup.x, pickup.y + 16 + bob, pickup.x + 17, pickup.y + bob);
      ctx.fill();
      text(ctx, '+50', pickup.x + 17, pickup.y - 12 + bob, 14, PALETTE.cream, 'center');
    }
  }

  function drawFallingKnife(ctx, knife) {
    if (knife.y < -30) {
      // Telegraph: a glint and a growing shadow where it will land.
      const blink = Math.sin(knife.warned * 14) > 0 ? 1 : 0.25;
      ctx.fillStyle = `rgba(223, 230, 234, ${blink})`;
      ctx.beginPath();
      ctx.moveTo(knife.x + 11, 0);
      ctx.lineTo(knife.x + 22, 26);
      ctx.lineTo(knife.x, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(58, 36, 16, 0.35)';
      ellipse(ctx, knife.x + 11, GROUND_Y + 4, 18, 5);
      return;
    }
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(knife.x, knife.y);
    ctx.lineTo(knife.x + 22, knife.y);
    ctx.lineTo(knife.x + 11, knife.y + knife.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(knife.x + 4, knife.y - 12, 14, 14);
  }

  function drawTurkey(ctx, turkey) {
    if (turkey.hidden) {
      // Only the tail feathers poke out of the hay.
      const hx = turkey.x + 20;
      ctx.fillStyle = PALETTE.turkeyTail;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(hx + i * 12, GROUND_Y - 88);
        ctx.lineTo(hx + i * 12 + 8, GROUND_Y - 116);
        ctx.lineTo(hx + i * 12 + 16, GROUND_Y - 88);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }
    const blink = turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const x = turkey.x;
    const y = turkey.y;
    const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 10 : 6;
    const sliding = turkey.sliding > 0;
    const bodyY = sliding ? y + 26 : y;
    const bodyH = sliding ? 34 : 46;

    // Legs: planted and swinging on the ground, tucked up while airborne.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (turkey.grounded) {
      ctx.moveTo(x + 26, bodyY + bodyH - 4);
      ctx.lineTo(x + 26 + legSwing, GROUND_Y);
      ctx.moveTo(x + 42, bodyY + bodyH - 4);
      ctx.lineTo(x + 42 - legSwing, GROUND_Y);
    } else {
      ctx.moveTo(x + 26, bodyY + bodyH - 4);
      ctx.lineTo(x + 30, bodyY + bodyH + 10);
      ctx.moveTo(x + 42, bodyY + bodyH - 4);
      ctx.lineTo(x + 38, bodyY + bodyH + 10);
    }
    ctx.stroke();

    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyTail;
    for (let i = -2; i <= 2; i += 1) {
      const angle = -Math.PI / 2 + i * 0.32;
      const tx = x + 8 + Math.cos(angle) * 34;
      const ty = bodyY + 16 + Math.sin(angle) * 34;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 9, 20, angle + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c98f2e';
    for (let i = -2; i <= 2; i += 1) {
      const angle = -Math.PI / 2 + i * 0.32;
      const tx = x + 8 + Math.cos(angle) * 30;
      const ty = bodyY + 16 + Math.sin(angle) * 30;
      ellipse(ctx, tx, ty, 4, 8);
    }

    // Body and wing.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, x + 34, bodyY + 22, 30, bodyH / 2);
    ctx.fillStyle = PALETTE.turkeyWing;
    ellipse(ctx, x + 30, bodyY + 24, 17, 12);

    // Head, beak, wattle, eye.
    const headX = x + 58;
    const headY = sliding ? bodyY + 6 : bodyY - 6;
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, headX, headY, 13, 12);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 2);
    ctx.lineTo(headX + 24, headY + 3);
    ctx.lineTo(headX + 10, headY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, headX + 12, headY + 12, 4, 8);
    ctx.fillStyle = '#2e1a0c';
    ellipse(ctx, headX + 5, headY - 3, 2.5, 2.5);
    ctx.globalAlpha = 1;
  }

  function drawFarmer(ctx, farmer, turkeyX) {
    const x = farmerX(farmer, turkeyX);
    if (x < -140 || x > VIEW_WIDTH + 40) return;
    const y = GROUND_Y - 148;
    const swing = Math.sin(farmer.walkPhase) * 12;
    const lunging = farmer.state === FARMER_LUNGE;
    const lean = lunging ? 14 : farmer.state === FARMER_CHASE ? 8 : 0;

    // Legs.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 92);
    ctx.lineTo(x + 40 + swing, GROUND_Y);
    ctx.moveTo(x + 62, y + 92);
    ctx.lineTo(x + 62 - swing, GROUND_Y);
    ctx.stroke();

    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, x + 22 + lean, y + 34, 80, 62, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 30 + lean, y + 60, 64, 40);
    ctx.fillStyle = '#d43d2a';
    ctx.fillRect(x + 30 + lean, y + 34, 10, 30);
    ctx.fillRect(x + 84 + lean, y + 34, 10, 30);

    // Arms reaching for the turkey, holding a net.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 92 + lean, y + 44);
    ctx.lineTo(x + 118 + lean, y + 26 + (lunging ? 10 : 0));
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 116 + lean, y + 30);
    ctx.lineTo(x + 138 + lean, y + 8);
    ctx.stroke();
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 142 + lean, y + 4, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 130 + lean, y + 4);
    ctx.lineTo(x + 154 + lean, y + 4);
    ctx.moveTo(x + 142 + lean, y - 8);
    ctx.lineTo(x + 142 + lean, y + 16);
    ctx.stroke();

    // Head: beard, nose, straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, x + 62 + lean, y + 18, 24, 22);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(ctx, x + 62 + lean, y + 32, 18, 12);
    ctx.fillStyle = '#2e1a0c';
    ellipse(ctx, x + 70 + lean, y + 12, 3, 3);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, x + 62 + lean, y - 2, 34, 9);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(x + 40 + lean, y - 22, 44, 22);
    ctx.fillStyle = '#d43d2a';
    ctx.fillRect(x + 40 + lean, y - 6, 44, 6);

    if (farmer.state === FARMER_CHASE) {
      text(ctx, '!', x + 62 + lean, y - 52, 44, PALETTE.danger, 'center', '900');
    } else if (farmer.state === FARMER_SEARCH) {
      text(ctx, '?', x + 62 + lean, y - 52, 40, PALETTE.cream, 'center', '900');
    }
  }

  function drawParticles(ctx, world) {
    for (const particle of world.particles) {
      ctx.globalAlpha = Math.max(0, particle.life);
      ctx.fillStyle = particle.color;
      ellipse(ctx, particle.x, particle.y, particle.size, particle.size * 0.6);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(ctx, world, farmer, turkey) {
    // Top bar.
    ctx.fillStyle = 'rgba(58, 36, 16, 0.72)';
    roundRect(ctx, 16, 14, 1248, 54, 12);
    ctx.fill();
    text(ctx, `SCORE ${Math.floor(world.score)}`, 36, 42, 24, PALETTE.cream);
    text(ctx, `${Math.floor(world.distanceM)} m`, 240, 42, 24, '#ffd94a');
    text(ctx, world.zone === 1 ? 'THE KITCHEN' : 'THE FARMYARD', 400, 42, 18, PALETTE.cream);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 620 + i * 40;
      ctx.fillStyle = i < world.lives ? '#e0483e' : 'rgba(255, 246, 224, 0.3)';
      ctx.beginPath();
      ctx.moveTo(hx, 52);
      ctx.bezierCurveTo(hx - 14, 34, hx - 26, 48, hx, 62);
      ctx.bezierCurveTo(hx + 26, 48, hx + 14, 34, hx, 52);
      ctx.fill();
    }
    text(ctx, `CORN ${world.corn}`, 760, 42, 22, PALETTE.cream);
    text(ctx, `ESCAPE AT ${1000} m`, 900, 42, 18, PALETTE.cream);

    // Farmer proximity bar: how close the farmer is behind the turkey.
    const barX = 16;
    const barY = 84;
    const barW = 300;
    ctx.fillStyle = 'rgba(58, 36, 16, 0.72)';
    roundRect(ctx, barX, barY, barW, 30, 8);
    ctx.fill();
    const closeness = 1 - farmer.gap / 340;
    ctx.fillStyle = closeness > 0.7 ? '#e0483e' : closeness > 0.4 ? '#f2a541' : '#7fae4c';
    roundRect(ctx, barX + 4, barY + 4, Math.max(8, (barW - 8) * closeness), 22, 6);
    ctx.fill();
    text(ctx, 'FARMER', barX + barW + 14, barY + 15, 16, PALETTE.cream);
    if (farmer.state === FARMER_CHASE) text(ctx, 'HE SPOTTED YOU — RUN!', barX + 120, barY + 52, 18, '#e0483e', 'left', '900');
    else if (farmer.state === FARMER_SEARCH) text(ctx, 'He lost you... stay hidden!', barX + 120, barY + 52, 18, '#7fae4c', 'left', '900');
    else if (farmer.state === FARMER_LUNGE) text(ctx, 'HE IS GRABBING!', barX + 120, barY + 52, 18, '#e0483e', 'left', '900');

    // Banner (zone change, spotted, hidden).
    if (world.bannerTime > 0 && world.banner) {
      ctx.fillStyle = 'rgba(58, 36, 16, 0.8)';
      ctx.font = '700 26px Trebuchet MS, Verdana, sans-serif';
      const width = ctx.measureText(world.banner).width + 48;
      roundRect(ctx, VIEW_WIDTH / 2 - width / 2, 150, width, 52, 12);
      ctx.fill();
      text(ctx, world.banner, VIEW_WIDTH / 2, 177, 26, '#ffd94a', 'center');
    }

    // Controls reminder, small.
    text(ctx, 'SPACE jump · ↓ slide · H hide · ← → shuffle · P pause · M sound', VIEW_WIDTH - 24, VIEW_HEIGHT - 18, 15, 'rgba(255, 246, 224, 0.85)', 'right');
    if (turkey.hideCooldown > 0) text(ctx, 'hide recharging...', turkey.x + 30, turkey.y - 14, 14, PALETTE.cream, 'center');
  }

  function drawTitle(ctx, world, best) {
    ctx.fillStyle = 'rgba(58, 36, 16, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text(ctx, 'TURKEY RUN', VIEW_WIDTH / 2, 150, 92, '#ffd94a', 'center', '900');
    text(ctx, '— Thanksgiving Escape —', VIEW_WIDTH / 2, 216, 30, PALETTE.cream, 'center');
    text(ctx, 'The farmer wants you for dinner. The oven is hot,', VIEW_WIDTH / 2, 300, 24, PALETTE.cream, 'center');
    text(ctx, 'the carving knives are out — and the kitchen is 1000 m away.', VIEW_WIDTH / 2, 334, 24, PALETTE.cream, 'center');
    text(ctx, 'SPACE / CLICK  jump      ↓  slide under the knives', VIEW_WIDTH / 2, 400, 22, '#fff6e0', 'center');
    text(ctx, '← →  shuffle      H  hide in the haystack', VIEW_WIDTH / 2, 432, 22, '#fff6e0', 'center');
    text(ctx, 'Dodge the oven, grab the corn, lose the farmer.', VIEW_WIDTH / 2, 478, 22, '#ffd94a', 'center');
    ctx.fillStyle = 'rgba(255, 246, 224, 0.9)';
    roundRect(ctx, VIEW_WIDTH / 2 - 230, 520, 460, 64, 14);
    ctx.fill();
    text(ctx, 'PRESS SPACE OR CLICK TO RUN', VIEW_WIDTH / 2, 553, 24, PALETTE.danger, 'center', '900');
    if (best > 0) text(ctx, `Best score: ${best}`, VIEW_WIDTH / 2, 620, 20, PALETTE.cream, 'center');
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(58, 36, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    text(ctx, 'PAUSED', VIEW_WIDTH / 2, 320, 72, PALETTE.cream, 'center', '900');
    text(ctx, 'Press P or SPACE to keep running', VIEW_WIDTH / 2, 400, 24, PALETTE.cream, 'center');
  }

  function drawOver(ctx, world, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(127, 174, 76, 0.55)' : 'rgba(58, 36, 16, 0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (escaped) {
      text(ctx, 'ESCAPED!', VIEW_WIDTH / 2, 170, 92, '#ffd94a', 'center', '900');
      text(ctx, 'Out the kitchen window and into the sunset —', VIEW_WIDTH / 2, 250, 26, PALETTE.cream, 'center');
      text(ctx, 'no turkey dinner this Thanksgiving!', VIEW_WIDTH / 2, 286, 26, PALETTE.cream, 'center');
    } else {
      text(ctx, 'CAUGHT!', VIEW_WIDTH / 2, 170, 92, '#e0483e', 'center', '900');
      text(ctx, 'The farmer got you... dinner is served.', VIEW_WIDTH / 2, 250, 26, PALETTE.cream, 'center');
      text(ctx, 'The oven was already hot. Better luck next run!', VIEW_WIDTH / 2, 286, 26, PALETTE.cream, 'center');
    }
    text(ctx, `SCORE ${Math.floor(world.score)}`, VIEW_WIDTH / 2, 360, 34, PALETTE.cream, 'center');
    text(ctx, `Distance ${Math.floor(world.distanceM)} m   ·   Corn ${world.corn}   ·   Feathers ${world.feathers}`, VIEW_WIDTH / 2, 408, 22, '#ffd94a', 'center');
    if (Math.floor(world.score) >= best && world.score > 0) {
      text(ctx, 'NEW BEST!', VIEW_WIDTH / 2, 452, 24, '#ffd94a', 'center', '900');
    } else {
      text(ctx, `Best score: ${best}`, VIEW_WIDTH / 2, 452, 22, PALETTE.cream, 'center');
    }
    ctx.fillStyle = 'rgba(255, 246, 224, 0.95)';
    roundRect(ctx, VIEW_WIDTH / 2 - 230, 500, 460, 64, 14);
    ctx.fill();
    text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_WIDTH / 2, 533, 22, PALETTE.danger, 'center', '900');
  }

  function draw(state, screen, best) {
    const { world, turkey, farmer } = state;
    drawSky(world);
    if (world.zone === 1) drawKitchenBackdrop(world);
    else drawFarmBackdrop(world);
    for (const hideout of world.hideouts) drawHaystack(ctx, hideout, world.zone === 1);
    for (const pickup of world.pickups) drawPickup(ctx, pickup, world.time);
    for (const obstacle of world.obstacles) drawObstacle(ctx, obstacle);
    for (const knife of world.falling) drawFallingKnife(ctx, knife);
    drawFarmer(ctx, farmer, turkey.x);
    drawTurkey(ctx, turkey);
    drawParticles(ctx, world);
    if (screen === SCREEN_TITLE) {
      drawHud(ctx, world, farmer, turkey);
      drawTitle(ctx, world, best);
    } else if (screen === SCREEN_PLAY) {
      drawHud(ctx, world, farmer, turkey);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(ctx, world, farmer, turkey);
      drawPaused(ctx);
    } else if (screen === SCREEN_OVER) {
      drawOver(ctx, world, best, false);
    } else if (screen === SCREEN_WIN) {
      drawOver(ctx, world, best, true);
    }
  }

  return { draw };
}
