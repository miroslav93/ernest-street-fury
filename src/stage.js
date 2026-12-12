'use strict';
// Frame rectangle, floor pivot, then grip position in logical atlas coordinates.
// The hero sheet is exported at double resolution for high-density displays.
const HERO = [
  [135, 16, 266, 396, 264, 397, 358, 138],
  [544, 32, 390, 380, 742, 398, 878, 140],
  [1070, 20, 270, 392, 1193, 397, 1301, 125],
  [106, 434, 334, 396, 240, 818, 408, 534],
  [512, 470, 456, 354, 716, 809, 932, 569],
  [1092, 428, 400, 402, 1204, 817, 1317, 539],
  [110, 846, 328, 321, 259, 1152, 403, 1004],
  [561, 868, 322, 392, 751, 1248, 835, 991],
  [1080, 882, 295, 378, 1230, 1251, 1318, 911],
];
const MOTION = [
  [40, 0, 390, 333, 224, 323],
  [620, 0, 263, 333, 701, 327],
  [1076, 0, 360, 334, 1260, 327],
  [49, 334, 390, 345, 227, 667],
  [614, 334, 264, 345, 710, 671],
  [1071, 334, 367, 345, 1260, 673],
  [24, 680, 403, 344, 214, 1013],
  [561, 680, 325, 344, 717, 1017],
  [1026, 680, 435, 344, 1273, 1019],
];
const RIVALS = [
  [72, 1, 285, 333, 211, 329],
  [523, 0, 369, 338, 700, 330],
  [1015, 1, 490, 334, 1200, 331],
  [73, 339, 286, 339, 213, 673],
  [519, 339, 378, 343, 707, 676],
  [1016, 339, 490, 340, 1200, 673],
  [61, 682, 297, 342, 209, 1017],
  [480, 686, 416, 338, 703, 1017],
  [957, 685, 535, 339, 1205, 1018],
];

class StageArt extends Art {
  viewport(w, h, touch) {
    const portrait = w / h < 0.94;
    const height = portrait ? Math.min(h * 0.78, w * 1.27) : h;
    const width = clamp((720 * w) / height, 584, 1760);
    const scale = w / width;
    const top = portrait ? (h - 720 * scale) * (touch ? 0.34 : 0.5) : Math.min(0, (h - 720 * scale) * 0.48);
    return { portrait, width, scale, top };
  }
  drawStage(g) {
    const { w, h, c, ui } = this,
      v = this.viewport(w, h, ui.touch);
    const art = this.images[g.level.art];
    const am = ui.still ? 0 : g.shake * v.scale;
    c.save();
    this.box(0, 0, w, h, INK);
    if (v.portrait) {
      c.save();
      c.globalAlpha = 0.3;
      c.drawImage(art, 0, 0, art.width, art.height * 0.7, -h * 0.6, 0, h * 1.7, h * 0.6);
      c.restore();
      this.box(0, 0, w, h, this.grad(0, 0, 0, h * 0.48, '#06081699', '#070d18'));
    }
    c.translate(am * (Math.random() - 0.5), v.top + am * (Math.random() - 0.5));
    c.scale(v.scale, v.scale);
    const bw = Math.max(1740, v.width + 90);
    const scroll = ((bw - v.width) * g.camera) / Math.max(1, g.length - v.width);
    c.drawImage(art, -scroll - 7, -6, bw + 14, 732);
    this.box(
      -5,
      0,
      v.width + 10,
      730,
      this.grad(0, 0, 0, 720, '#05102433', '#060b1b17', '#070a1920', '#06091750')
    );
    if (v.portrait) {
      this.box(-7, -8, v.width + 14, 126, this.grad(0, -8, 0, 118, INK, '#080e1800'));
      this.box(-7, 670, v.width + 14, 60, this.grad(0, 670, 0, 720, '#080e1800', INK));
    }
    c.translate(-g.camera, 0);
    if (!ui.still) this.weather(g);
    const people = [g.player, ...g.enemies];
    for (const e of people) {
      const size = e.type === 2 ? 117 : e === g.player ? 84 : 87;
      this.ellipse(e.x, e.y - 2, size, 15, '#04021191');
      this.ellipse(e.x, e.y - 1, size * 0.77, 9, '#03020c99');
      if (e === g.player) this.ellipse(e.x, e.y - 3, 86, 15, null, '#ffce32bb', 2.4);
      if (e.attack?.special && !e.attack.fired) {
        this.ellipse(e.x, e.y, 345, 149, '#ff154715', '#ff4790', 3);
        this.ellipse(
          e.x,
          e.y,
          (345 * e.attack.t) / e.attack.wind,
          (149 * e.attack.t) / e.attack.wind,
          '#ff12562a'
        );
      }
    }
    for (const d of g.drops) this.pickup(d, g.time);
    people.sort((a, b) => a.y - b.y);
    for (const e of people) this.fighter(e, e === g.player, g);
    for (const f of g.effects) this.fx(f);
    c.restore();
    if (g.red > 0 && !ui.still) {
      const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.64);
      gr.addColorStop(0, '#f62e1b00');
      gr.addColorStop(1, '#fa271290');
      c.save();
      c.globalAlpha = g.red * 3.3;
      this.box(0, 0, w, h, gr);
      c.restore();
    }
  }

  weather(g) {
    const { time: t, camera: x, width: w, stage } = g;
    for (let i = 0; i < 54; i++) {
      const speed = hash(i) * 0.5 + 0.5;
      const u = ((hash(i + 55) * w + x * 0.85 + 78 * t * speed) % w) + x;
      const y = ((((hash(i + 132) + t * (stage === 1 ? 1.25 : -0.18) * speed) % 1) + 1) % 1) * 720;
      if (stage === 1) this.shape([u, y, u + 2, y, u + 8, y - 36], '#a2d7ff52');
      else if (stage === 2)
        this.shape([u, y, u + 6, y + 1, u + 3, y + 6, u - 2, y + 5], i % 2 ? '#ff348ab0' : '#ffb71ac0');
      else this.shape([u - 2, y + 3, u + 1, y - 2, u + 6, y - 5, u + 2, y], '#ffbb4b9e');
    }
  }

  fighter(e, hero, g) {
    const c = this.c,
      boss = e.type === 2;
    const a = e.attack,
      winding = a && !a.fired;
    let index = 0,
      sheet = hero ? HERO : RIVALS;
    if (hero) {
      if (e.stun > 0 || !e.hp) index = 7;
      else if (a && a.t > a.wind * 0.52 && a.t < a.duration * 0.89) {
        index = { jab: 3, cross: 4, kick: 5, fly: 5, fury: 8, swing: 3 }[a.kind];
      } else if (e.z) index = 6;
      else if (e.moving && !a) index = (Math.floor(e.stride) % 2) + 1;
    } else {
      index = e.type * 3;
      if (e.stun > 0 || !e.hp) {
        sheet = MOTION;
        index += 2;
      } else if (a?.fired) index += 2;
      else if (e.moving) {
        const step = Math.floor(e.stride) % 4;
        if (step === 0) index++;
        else {
          sheet = MOTION;
          index += step % 2;
        }
      }
    }
    const [x, y, w, h, ox, oy, hx, hy] = sheet[index];
    const size = (hero ? 0.625 : boss ? 0.814 : 0.642) * (1 + (e.y - 575) * 0.00084);
    const nod = e.moving && !a ? Math.abs(Math.sin(e.stride)) * 9 : 0;
    c.save();
    c.translate(e.x, e.y - e.z - nod);
    c.scale(size * e.dir, size);
    if (!e.hp) {
      c.globalAlpha = Math.min(1, e.death * 4);
      c.translate(0, -92);
      c.rotate(-Math.min(1, (0.7 - e.death) * 2.5) * 1.36);
      c.translate(0, 92);
    } else if (winding) {
      c.rotate(hero ? -0.054 : -0.14);
      c.scale(1, 0.94);
    } else if (!hero && e.stun > 0) {
      c.rotate(-0.055);
    } else if (!a && !e.moving && !e.z) c.scale(1, 1 + Math.sin(g.time * 5 + e.x) * 0.012);
    if (hero && e.inv > 0 && !a && Math.sin(g.time * 30) > 0) c.globalAlpha = 0.65;
    const image = this.images[hero ? 'hero' : sheet === MOTION ? 'motion' : 'rivals'];
    if (hero) c.imageSmoothingQuality = 'medium';
    const res = hero ? 2 : 1;
    const drawFrame = () => c.drawImage(image, x * res, y * res, w * res, h * res, x - ox, y - oy, w, h);
    if (hero && a?.kind === 'fury') {
      c.save();
      c.shadowColor = BLUE;
      c.shadowBlur = 24;
      drawFrame();
      c.restore();
    }
    drawFrame();
    if (e.flash > 0 && !this.ui.still) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.83;
      drawFrame();
      c.restore();
    }
    const tool = a?.weapon || e.weapon;
    if (hero && tool && (!a || a.kind === 'swing') && e.hp && e.stun <= 0) {
      c.save();
      c.translate(hx - ox, hy - oy);
      c.rotate(a ? -0.19 + 1.92 * Math.sin((Math.PI * a.t) / a.duration) : 0.48);
      c.scale(1.12, 1.12);
      this.item(tool);
      c.restore();
      // Keep the gloved fingers in front of the handle.
      c.save();
      c.beginPath();
      c.ellipse(hx - ox, hy - oy, 13, 10, 0, 0, TAU);
      c.clip();
      drawFrame();
      c.restore();
    }
    c.restore();

    if (!e.hp) return;
    const sy = e.y - e.z - (hero ? 249 : boss ? 296 : 235);
    if (!hero && !boss && (e.hp < e.maxHp || a)) {
      this.box(e.x - 39, sy, 78, 9, INK);
      this.box(e.x - 37, sy + 2, (e.hp / e.maxHp) * 74, 5, '#ff5842');
    }
    if (!hero && winding) {
      this.label(a.special ? 'JUMP!' : a.charge ? '!!' : '!', e.x, sy - 25, 43, a.special ? '#ff59aa' : GOLD, {
        stroke: 7,
      });
    }
    if (hero && g.time < 3.4 && !e.moving && !a && !e.stun && g.stage === 0) {
      this.label('P1', e.x, sy - 25, 25, GOLD, { stroke: 5 });
      this.shape([e.x - 11, sy - 11, e.x + 11, sy - 11, e.x, sy], GOLD, INK, 2);
    }
  }

  item(type) {
    const props = this.images.items;
    switch (type) {
      case 'wrench':
        this.c.drawImage(props, 127, 12, 256, 1012, -26, -149, 52, 210);
        break;
      case 'ratchet':
        this.c.drawImage(props, 445, 12, 236, 1012, -22, -154, 44, 203);
        break;
      case 'food':
        this.c.drawImage(props, 773, 9, 697, 516, -59, -43, 118, 87);
        break;
      case 'coffee':
        this.c.drawImage(props, 804, 536, 610, 483, -49, -39, 98, 78);
        break;
    }
  }

  pickup(d, t) {
    const c = this.c,
      col = ITEMS[d.type].color;
    const y = d.y - 48 + Math.sin(t * 4 + d.x) * 4;
    c.save();
    this.ellipse(d.x, d.y, 49, 9, '#080914bf', col, 2);
    c.translate(d.x, y);
    const glow = c.createRadialGradient(0, 0, 6, 0, 0, 58);
    glow.addColorStop(0, col + 'b0');
    glow.addColorStop(1, col + '00');
    this.box(-60, -60, 120, 120, glow);
    if (ITEMS[d.type].uses) {
      c.scale(0.54, 0.54);
      c.rotate(0.93);
      c.translate(0, 46);
    } else c.scale(0.83, 0.83);
    this.item(d.type);
    c.restore();
    this.shape([d.x - 9, y - 57, d.x + 9, y - 57, d.x, y - 47], col, INK, 2);
  }

  fx(f) {
    const c = this.c;
    c.save();
    c.translate(f.x, f.y);
    const t = 1 - f.life / f.total;
    c.globalAlpha = Math.min(1, (1 - t) * 2.5);
    switch (f.kind) {
      case 'word':
        this.label(f.text.toUpperCase(), 0, 0, 27 + 6 * (1 - t), f.color, { stroke: 5 });
        break;
      case 'spark':
        c.rotate(Math.atan2(f.vy, f.vx));
        this.shape([-21, 0, 3, 2, 8, 0, 0, -2], f.color);
        break;
      case 'impact':
        c.rotate(f.angle);
        c.scale(1 + t, 1 + t);
        for (let i = 0; i < 10; i++) {
          this.shape([0, -6, 35 + hash(i) * 29, 0, 0, 8], i % 2 ? '#fffbda' : f.color);
          c.rotate(0.628);
        }
        break;
      case 'pulse':
        for (let i = 0; i < 3; i++) {
          const r = Math.max(0, f.radius * Math.sqrt(t) - i * 17);
          this.ellipse(0, 0, r, r * (f.flat ? 0.43 : 0.59), null, i === 1 ? PAPER : f.color, (1 - t) * 9 + 2);
        }
        break;
      case 'dust':
        for (let i = -3; i <= 3; i++)
          this.ellipse(i * (15 + t * 19), -13 * hash(i) * t, 17 * t + 2, 10 * t, '#efca9650');
        break;
      case 'arc':
        c.scale(f.dir, 1);
        c.rotate(-0.26 + t * 0.69);
        c.fillStyle = f.color;
        c.beginPath();
        c.moveTo(f.radius * 0.35, -80);
        c.quadraticCurveTo(f.radius * 1.52, -37, f.radius * 0.8, 55);
        c.quadraticCurveTo(f.radius * 1.17, -30, f.radius * 0.35, -80);
        c.fill();
        break;
    }
    c.restore();
  }
}
