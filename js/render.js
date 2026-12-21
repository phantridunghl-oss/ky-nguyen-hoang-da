window.KNG = window.KNG || {};

(function() {
  const R = {};
  R.assets = {};
  R.sprites = {};
  R.ready = false;

  // Load real CC0 PNG assets from assets/ (downloaded from pixel-boy/NinjaAdventure CC0)
  const ASSET_LIST = {
    samurai_blue: 'assets/character_samurai_blue_sprite.png',
    samurai_green: 'assets/character_samurai_green_samurai_green.png',
    ninja_blue: 'assets/character_ninja_blue_sprite.png',
    pig: 'assets/character_pig_pig.png',
    shadow: 'assets/character_Shadow.png',
    crate: 'assets/destroyable_crate.png',
    pot: 'assets/destroyable_pot.png',
    grass: 'assets/destroyable_grass.png',
    wpn_bone: 'assets/weapon_bone_sprite.png',
    wpn_sword: 'assets/weapon_big_sword_sprite.png',
    wpn_axe: 'assets/weapon_axe_sprite.png'
  };

  R.loadAssets = function() {
    Object.keys(ASSET_LIST).forEach(k => {
      const img = new Image();
      img.onload = () => { R.assets[k] = img; };
      img.onerror = () => { R.assets[k] = null; };
      img.src = ASSET_LIST[k];
    });
  };

  // Automatic 1px black outline baker for crisp 32x32 HD Pixel Art sprites
  function applyOutline32(srcCanvas) {
    const w = srcCanvas.width, h = srcCanvas.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const octx = out.getContext('2d');
    const sctx = srcCanvas.getContext('2d');
    const sdata = sctx.getImageData(0, 0, w, h).data;
    const oimg = octx.createImageData(w, h);
    const od = oimg.data;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (sdata[i + 3] > 20) {
          od[i] = sdata[i]; od[i + 1] = sdata[i + 1]; od[i + 2] = sdata[i + 2]; od[i + 3] = 255;
        } else {
          // Check 4-neighbors for 1px black outline
          let edge = false;
          const nb = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]];
          for (let n = 0; n < 4; n++) {
            const nx = nb[n][0], ny = nb[n][1];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
              if (sdata[(ny * w + nx) * 4 + 3] > 20) { edge = true; break; }
            }
          }
          if (edge) {
            od[i] = 11; od[i + 1] = 13; od[i + 2] = 18; od[i + 3] = 255;
          }
        }
      }
    }
    octx.putImageData(oimg, 0, 0);
    return out;
  }

  function makeCanvas32(drawFn) {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    return applyOutline32(c);
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Bake high-detail 32x32 Outlined Pixel Art Sprites for Trees, Structures, Chests, Heroes & Creatures
  R.bakeTree = function(kind) {
    const key = 'tree_' + kind;
    if (R.sprites[key]) return R.sprites[key];
    const c = makeCanvas32(ctx => {
      if (kind === 'pine') {
        px(ctx, 13, 21, 6, 9, '#6e4728');
        px(ctx, 14, 21, 2, 9, '#8c5d37');
        px(ctx, 5, 16, 22, 7, '#1d5c33');
        px(ctx, 7, 11, 18, 7, '#267841');
        px(ctx, 10, 6, 12, 7, '#349952');
        px(ctx, 13, 3, 6, 4, '#56c76b');
        px(ctx, 9, 13, 4, 2, '#4ad167');
        px(ctx, 18, 17, 5, 2, '#164527');
      } else if (kind === 'autumn') {
        px(ctx, 13, 20, 6, 10, '#5e3c25');
        px(ctx, 14, 20, 2, 10, '#7c5132');
        px(ctx, 4, 10, 24, 11, '#b83b1d');
        px(ctx, 6, 6, 20, 10, '#e66422');
        px(ctx, 9, 4, 14, 7, '#ff9d2e');
        px(ctx, 12, 6, 6, 3, '#ffd24d');
        px(ctx, 7, 15, 5, 3, '#ff772e');
      } else if (kind === 'sakura') {
        px(ctx, 13, 20, 6, 10, '#69433a');
        px(ctx, 14, 20, 2, 10, '#85574c');
        px(ctx, 4, 10, 24, 11, '#d95f8f');
        px(ctx, 6, 6, 20, 11, '#f78ab8');
        px(ctx, 9, 4, 14, 7, '#ffc2dc');
        px(ctx, 12, 7, 5, 3, '#ffe6f1');
        px(ctx, 6, 16, 4, 3, '#ffb0d2');
      } else if (kind === 'willow') {
        px(ctx, 13, 18, 6, 12, '#614229');
        px(ctx, 5, 6, 22, 10, '#449e5e');
        px(ctx, 8, 4, 16, 6, '#75d47b');
        // Hanging vines
        for (let x = 6; x <= 24; x += 3) {
          px(ctx, x, 13, 2, (x % 2 === 0 ? 11 : 14), x % 2 === 0 ? '#5ab86e' : '#3d8f52');
        }
      } else if (kind === 'bamboo') {
        for (const bx of [8, 15, 22]) {
          px(ctx, bx, 6, 3, 24, '#47a347');
          px(ctx, bx, 6, 1, 24, '#79d962');
          px(ctx, bx, 12, 3, 1, '#266126');
          px(ctx, bx, 19, 3, 1, '#266126');
          px(ctx, bx - 3, 8 + (bx % 3), 5, 2, '#6ad15a');
          px(ctx, bx + 2, 14, 5, 2, '#3d9941');
        }
      } else if (kind === 'rock') {
        px(ctx, 6, 16, 20, 12, '#697485');
        px(ctx, 9, 11, 14, 8, '#8a96a8');
        px(ctx, 11, 12, 8, 4, '#b8c3d4');
        px(ctx, 7, 22, 18, 6, '#4f5866');
      }
    });
    R.sprites[key] = c;
    return c;
  };

  R.bakeChest = function(tier, opened) {
    const key = `chest_${tier}_${opened ? 1 : 0}`;
    if (R.sprites[key]) return R.sprites[key];
    const pal = tier === 'gold'
      ? { body: '#c48914', hi: '#ffe066', trim: '#704b08', gem: '#2ae8ff' }
      : tier === 'silver'
      ? { body: '#7c8ca3', hi: '#d6e4f5', trim: '#435063', gem: '#b86bff' }
      : { body: '#8f5932', hi: '#c98855', trim: '#523018', gem: '#ffd24d' };
    const c = makeCanvas32(ctx => {
      px(ctx, 6, opened ? 12 : 13, 20, opened ? 14 : 13, pal.body);
      px(ctx, 7, 13, 18, 4, pal.hi);
      px(ctx, 6, 19, 20, 2, pal.trim);
      px(ctx, 14, 17, 4, 5, pal.hi);
      px(ctx, 15, 18, 2, 3, opened ? '#111' : pal.gem);
      if (opened) {
        px(ctx, 6, 8, 20, 6, '#261a12');
        px(ctx, 7, 6, 18, 3, pal.hi);
      }
    });
    R.sprites[key] = c;
    return c;
  };

  R.bakeHero = function(hero) {
    const key = 'hero_' + hero.id;
    if (R.sprites[key]) return R.sprites[key];
    const c = makeCanvas32(ctx => {
      // Cape
      px(ctx, 9, 13, 14, 12, hero.capeColor || '#264673');
      // Legs / boots
      px(ctx, 11, 24, 4, 5, '#2b2d38');
      px(ctx, 17, 24, 4, 5, '#2b2d38');
      // Torso armor
      px(ctx, 10, 14, 12, 11, hero.color);
      px(ctx, 12, 15, 8, 3, hero.accent);
      // Arms
      px(ctx, 7, 15, 3, 7, '#f2c89d');
      px(ctx, 22, 15, 3, 7, '#f2c89d');
      // Head
      px(ctx, 10, 5, 12, 10, '#f5d0a9');
      // Eyes
      px(ctx, 12, 10, 2, 2, '#14141c');
      px(ctx, 18, 10, 2, 2, '#14141c');
      // Hair / Helmet
      px(ctx, 9, 3, 14, 5, hero.accent);
      px(ctx, 9, 6, 3, 5, hero.color);
      px(ctx, 20, 6, 3, 5, hero.color);
      // Weapon emblem
      px(ctx, 24, 8, 3, 14, hero.id === 'torin' ? '#2ae8ff' : hero.id === 'sera' ? '#d47aff' : '#e6eef5');
    });
    R.sprites[key] = c;
    return c;
  };

  R.bakeCreature = function(spec) {
    const key = 'cr_' + spec.id;
    if (R.sprites[key]) return R.sprites[key];
    const c = makeCanvas32(ctx => {
      const col = spec.color, acc = spec.accent;
      const mechaEye = spec.mecha ? '#00f7ff' : '#121218';
      const s = spec.shape;
      if (s === 'rex' || s === 'raptor') {
        const big = s === 'rex';
        // Tail
        px(ctx, 3, big ? 17 : 18, 9, big ? 5 : 3, col);
        // Body
        px(ctx, 9, big ? 12 : 14, big ? 12 : 10, big ? 11 : 8, col);
        px(ctx, 11, big ? 18 : 18, big ? 8 : 6, 4, acc);
        // Head
        px(ctx, big ? 17 : 16, big ? 5 : 8, big ? 11 : 10, big ? 9 : 7, col);
        px(ctx, big ? 23 : 21, big ? 11 : 12, 4, 2, '#fff');
        px(ctx, big ? 22 : 21, big ? 7 : 10, 2, 2, mechaEye);
        // Legs
        px(ctx, 11, 22, 4, 7, col);
        px(ctx, 17, 22, 4, 7, col);
        if (spec.mecha) { px(ctx, 12, 13, 6, 2, '#00f7ff'); px(ctx, 6, 18, 3, 2, '#00f7ff'); }
      } else if (s === 'trike' || s === 'stego' || s === 'mammoth') {
        // Heavy quad
        px(ctx, 6, 12, 18, 11, col);
        px(ctx, 8, 22, 4, 6, col);
        px(ctx, 18, 22, 4, 6, col);
        px(ctx, 20, 10, 8, 10, col);
        px(ctx, 24, 13, 2, 2, mechaEye);
        if (s === 'trike') {
          px(ctx, 26, 9, 4, 2, acc);
          px(ctx, 26, 14, 3, 2, acc);
          px(ctx, 19, 8, 4, 5, acc);
        } else if (s === 'stego') {
          for (let x = 8; x <= 19; x += 4) px(ctx, x, 8, 3, 4, acc);
        } else {
          px(ctx, 25, 16, 4, 6, acc); // tusks & trunk
          px(ctx, 22, 19, 3, 7, col);
        }
      } else if (s === 'shark' || s === 'aqua') {
        px(ctx, 3, 14, 6, 6, col);
        px(ctx, 7, 12, 18, 9, col);
        px(ctx, 10, 18, 13, 3, acc);
        px(ctx, 13, 6, 5, 6, s === 'shark' ? col : acc);
        px(ctx, 22, 14, 2, 2, mechaEye);
        if (spec.mecha) px(ctx, 10, 14, 10, 2, '#00f7ff');
      } else if (s === 'crab') {
        px(ctx, 8, 13, 16, 10, col);
        px(ctx, 4, 9, 5, 6, acc);
        px(ctx, 23, 9, 5, 6, acc);
        px(ctx, 6, 22, 4, 4, col);
        px(ctx, 22, 22, 4, 4, col);
        px(ctx, 12, 15, 2, 2, mechaEye);
        px(ctx, 18, 15, 2, 2, mechaEye);
      } else if (s === 'bird') {
        // Wings
        px(ctx, 2, 8, 11, 7, col);
        px(ctx, 19, 8, 11, 7, col);
        px(ctx, 3, 11, 8, 3, acc);
        px(ctx, 21, 11, 8, 3, acc);
        // Body & beak
        px(ctx, 12, 10, 8, 12, col);
        px(ctx, 13, 5, 6, 6, col);
        px(ctx, 15, 9, 5, 2, acc);
        px(ctx, 15, 6, 2, 2, mechaEye);
        if (spec.mecha) px(ctx, 14, 13, 4, 3, acc);
      } else {
        // quad (wolf / tiger / mecha_wolf)
        px(ctx, 4, 16, 6, 3, col);
        px(ctx, 8, 14, 15, 8, col);
        px(ctx, 19, 9, 8, 8, col);
        px(ctx, 20, 6, 2, 3, acc);
        px(ctx, 24, 6, 2, 3, acc);
        px(ctx, 24, 11, 2, 2, mechaEye);
        px(ctx, 9, 22, 3, 6, col);
        px(ctx, 19, 22, 3, 6, col);
        if (spec.mecha) px(ctx, 11, 15, 8, 2, '#00f7ff');
      }
    });
    R.sprites[key] = c;
    return c;
  };

  R.drawHeroAvatar = function(canvas, hero) {
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Warm backdrop
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, hero.color);
    g.addColorStop(1, '#141a26');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const ext = hero.spriteKey && R.assets[hero.spriteKey];
    if (ext && ext.complete && ext.naturalWidth >= 64) {
      ctx.drawImage(ext, 0, 0, 16, 16, 4, 6, 48, 48);
    } else {
      const spr = R.bakeHero(hero);
      ctx.drawImage(spr, 2, 0, 28, 26, 2, 2, 52, 52);
    }
  };

  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.fillStyle = `rgba(0,0,0,${alpha || 0.34})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawStructure(ctx, st, t) {
    const x = st.x, y = st.y;
    ctx.save();
    if (st.type === 'stone_gate') {
      drawShadow(ctx, x, y + 20, 74, 18, 0.36);
      // Carved stone pillars
      px(ctx, x - 64, y - 62, 28, 82, '#7d8896');
      px(ctx, x + 36, y - 62, 28, 82, '#7d8896');
      px(ctx, x - 72, y - 78, 144, 22, '#626d7d');
      px(ctx, x - 66, y - 72, 132, 10, '#96a2b2');
      // Black crisp outline
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2;
      ctx.strokeRect(x - 64, y - 62, 28, 82);
      ctx.strokeRect(x + 36, y - 62, 28, 82);
      ctx.strokeRect(x - 72, y - 78, 144, 22);
      // Glowing rune motif
      px(ctx, x - 8, y - 70, 16, 6, '#f5b942');
      px(ctx, x - 54, y - 34, 8, 22, '#2ae8ff');
      px(ctx, x + 46, y - 34, 8, 22, '#2ae8ff');
    } else if (st.type === 'tent') {
      drawShadow(ctx, x, y + 18, 44, 14);
      ctx.fillStyle = '#e0cfa6';
      ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x - 42, y + 16); ctx.lineTo(x + 42, y + 16); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#b84232';
      ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x - 16, y - 16); ctx.lineTo(x + 16, y - 16); ctx.closePath(); ctx.fill();
      px(ctx, x - 10, y - 10, 20, 26, '#2b1e16');
    } else if (st.type === 'house_tile' || st.type === 'house_thatch') {
      drawShadow(ctx, x, y + 24, 52, 16);
      px(ctx, x - 44, y - 20, 88, 44, '#d9c6a3');
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 44, y - 20, 88, 44);
      px(ctx, x - 11, y - 2, 22, 26, '#5c3a21');
      px(ctx, x - 34, y - 6, 16, 14, '#7fd6ff');
      px(ctx, x + 18, y - 6, 16, 14, '#7fd6ff');
      // Roof
      ctx.fillStyle = st.type === 'house_tile' ? '#365880' : '#c99842';
      ctx.beginPath(); ctx.moveTo(x - 54, y - 18); ctx.lineTo(x, y - 64); ctx.lineTo(x + 54, y - 18); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke();
      px(ctx, x - 48, y - 22, 96, 5, st.type === 'house_tile' ? '#4c79ad' : '#e6b85c');
    } else if (st.type === 'forge') {
      drawShadow(ctx, x, y + 14, 34, 12);
      px(ctx, x - 28, y - 24, 56, 36, '#555e6e');
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 28, y - 24, 56, 36);
      // Glowing molten hearth
      const pulse = 0.7 + 0.3 * Math.sin(t * 7);
      ctx.fillStyle = `rgba(255, 110, 30, ${pulse})`;
      ctx.fillRect(x - 16, y - 12, 32, 18);
      px(ctx, x - 10, y - 8, 20, 10, '#ffe266');
      // Anvil
      px(ctx, x + 32, y - 4, 20, 10, '#303642');
      ctx.strokeRect(x + 32, y - 4, 20, 10);
    } else if (st.type === 'incubator') {
      drawShadow(ctx, x, y + 14, 28, 10);
      px(ctx, x - 22, y - 26, 44, 38, '#3b4f69');
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(x - 22, y - 26, 44, 38);
      ctx.fillStyle = `rgba(74, 240, 255, ${0.45 + 0.25 * Math.sin(t * 5)})`;
      ctx.beginPath(); ctx.ellipse(x, y - 8, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a8fbff'; ctx.stroke();
    } else if (st.type === 'hero_pedestal') {
      drawShadow(ctx, x, y + 12, 26, 10);
      ctx.fillStyle = '#8b99ab';
      ctx.beginPath(); ctx.ellipse(x, y, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd866';
      ctx.beginPath(); ctx.arc(x, y - 16 + Math.sin(t * 4) * 3, 9, 0, Math.PI * 2); ctx.fill();
      ctx.stroke();
    }
    if (st.label) {
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(st.label, x + 1, y + 33);
      ctx.fillStyle = st.interact ? '#ffe680' : '#f2f2f2'; ctx.fillText(st.label, x, y + 32);
    }
    ctx.restore();
  }

  function drawNameplate(ctx, x, y, lv, name, hp, maxHp, opts) {
    opts = opts || {};
    const barW = opts.wide ? 66 : 48;
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
    ctx.save();
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    const label = `[Lv.${lv}] ${name}`;
    const col = opts.nameColor || '#ffffff';
    ctx.fillStyle = '#000'; ctx.fillText(label, x + 1, y - 11);
    ctx.fillStyle = col; ctx.fillText(label, x, y - 12);

    ctx.fillStyle = '#0d1017';
    ctx.fillRect(x - barW / 2 - 1, y - 8, barW + 2, 6);
    ctx.fillStyle = opts.barColor || (ratio > 0.5 ? '#3dd167' : ratio > 0.25 ? '#f5b942' : '#eb4034');
    ctx.fillRect(x - barW / 2, y - 7, barW * ratio, 4);

    if (opts.torpor && opts.torpor > 0) {
      const tr = Math.min(1, opts.torpor / 100);
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 3);
      ctx.fillStyle = '#b96eff'; ctx.fillRect(x - barW / 2, y - 1, barW * tr, 3);
    }
    if (opts.emp && opts.emp > 0) {
      const er = Math.min(1, opts.emp / 100);
      ctx.fillStyle = '#0d1017'; ctx.fillRect(x - barW / 2, y - 1, barW, 3);
      ctx.fillStyle = '#2ae8ff'; ctx.fillRect(x - barW / 2, y - 1, barW * er, 3);
    }
    if (opts.statusText) {
      ctx.fillStyle = '#ffe875';
      ctx.fillText(opts.statusText, x, y - 23);
    }
    ctx.restore();
  }

  R.render = function(ctx, state, vw, vh) {
    const zone = window.KNG.ZONES[state.zoneId];
    if (!zone) return;
    const t = state.time;
    const camX = state.camX, camY = state.camY;
    const lowFx = state.settings.quality === 'low';

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = zone.isSky ? '#2d68bd' : '#0b0e14';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(Math.round(vw / 2 - camX), Math.round(vh / 2 - camY));

    // SKY ISLANDS abyss clouds
    if (zone.isSky) {
      const cloudStep = 260;
      for (let cy = 0; cy < zone.height; cy += cloudStep) {
        for (let cx = 0; cx < zone.width; cx += cloudStep) {
          const drift = ((t * 16 + cx * 0.3) % 180);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.ellipse(cx + drift, cy + 80, 95, 36, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Draw floating islands with rocky underside
      (zone.islands || []).forEach(isl => {
        ctx.fillStyle = '#4e4138';
        ctx.fillRect(isl.x + 12, isl.y + isl.h - 8, isl.w - 24, 52);
        ctx.fillStyle = '#362d26';
        ctx.fillRect(isl.x + 36, isl.y + isl.h + 44, isl.w - 72, 26);
        ctx.fillStyle = '#5eb054';
        ctx.fillRect(isl.x, isl.y, isl.w, isl.h);
        ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 3;
        ctx.strokeRect(isl.x, isl.y, isl.w, isl.h);
        // Grass rim
        ctx.fillStyle = '#7ce063';
        ctx.fillRect(isl.x, isl.y, isl.w, 8);
      });
    } else {
      // Tile-checker ground
      const tile = 96;
      const sx = Math.max(0, Math.floor((camX - vw / 2) / tile) * tile);
      const ex = Math.min(zone.width, Math.ceil((camX + vw / 2) / tile) * tile);
      const sy = Math.max(0, Math.floor((camY - vh / 2) / tile) * tile);
      const ey = Math.min(zone.height, Math.ceil((camY + vh / 2) / tile) * tile);
      for (let y = sy; y < ey; y += tile) {
        for (let x = sx; x < ex; x += tile) {
          ctx.fillStyle = (((x + y) / tile) % 2 === 0) ? zone.bg : zone.bgAlt;
          ctx.fillRect(x, y, tile, tile);
        }
      }
      // Path crossroad hint
      ctx.fillStyle = zone.pathColor;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(zone.width / 2 - 48, 80, 96, zone.height - 160);
      ctx.fillRect(80, zone.height / 2 - 48, zone.width - 160, 96);
      ctx.globalAlpha = 1;
    }

    // Wildflower patches
    if (zone.flowers) {
      zone.flowers.forEach(f => {
        if (Math.abs(f.x - camX) > vw * 0.65 || Math.abs(f.y - camY) > vh * 0.65) return;
        ctx.fillStyle = f.c;
        ctx.fillRect(f.x, f.y, 4, 4);
        ctx.fillRect(f.x + 6, f.y + 3, 4, 4);
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(f.x + 1, f.y + 1, 2, 2);
      });
    }

    // Rivers / Lakes / Lava with lilypads & overhanging grass edges
    (zone.rivers || []).forEach(rv => {
      // Grass overhanging rim
      ctx.fillStyle = zone.isLava ? '#241412' : '#2d6b2d';
      ctx.fillRect(rv.x - 4, rv.y - 6, rv.w + 8, rv.h + 12);
      ctx.fillStyle = zone.waterColor;
      ctx.fillRect(rv.x, rv.y, rv.w, rv.h);
      // Shimmer ripples
      ctx.fillStyle = zone.isLava ? 'rgba(255,215,75,0.45)' : 'rgba(180,250,255,0.32)';
      for (let rx = rv.x + 20; rx < rv.x + rv.w - 30; rx += 90) {
        const off = Math.sin(t * 2.2 + rx * 0.03) * 14;
        ctx.fillRect(rx + off, rv.y + 24 + ((rx * 7) % Math.max(40, rv.h - 48)), 34, 4);
      }
      // Lilypads / Lotus on water
      if (!zone.isLava && !zone.isCave) {
        for (let lx = rv.x + 48; lx < rv.x + rv.w - 48; lx += 150) {
          const ly = rv.y + 36 + ((lx * 13) % Math.max(30, rv.h - 70));
          const bob = Math.sin(t * 1.8 + lx * 0.1) * 2;
          ctx.fillStyle = '#2d9e4d';
          ctx.beginPath(); ctx.arc(lx, ly + bob, 9, 0.3, Math.PI * 1.9); ctx.lineTo(lx, ly + bob); ctx.fill();
          ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 1; ctx.stroke();
          if (lx % 300 < 150) {
            ctx.fillStyle = '#ff99c2';
            ctx.beginPath(); ctx.arc(lx, ly + bob - 2, 3.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    });

    // Multi-elevation 2.5D Cliffs
    (zone.cliffs || []).forEach(cl => {
      // Front drop wall
      ctx.fillStyle = zone.id === 'frost_peaks' ? '#6c91ad' : zone.id === 'volcano_crater' ? '#2e1f1d' : '#6b5344';
      ctx.fillRect(cl.x, cl.y + cl.h - 14, cl.w, 42);
      ctx.fillStyle = zone.bg;
      ctx.fillRect(cl.x, cl.y - 16, cl.w, cl.h);
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2;
      ctx.strokeRect(cl.x, cl.y - 16, cl.w, cl.h);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(cl.x, cl.y - 16, cl.w, 6);
    });

    // Stairs & Bridges & Waterfalls
    (zone.stairs || []).forEach(st => {
      ctx.fillStyle = '#b59d7e';
      ctx.fillRect(st.x, st.y, st.w, st.h);
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 1;
      for (let i = 0; i < st.h; i += 10) ctx.strokeRect(st.x, st.y + i, st.w, 10);
    });
    (zone.bridges || []).forEach(br => {
      ctx.fillStyle = '#8c5d32';
      ctx.fillRect(br.x, br.y, br.w, br.h);
      ctx.fillStyle = '#633f1f';
      for (let by = br.y; by < br.y + br.h; by += 18) ctx.fillRect(br.x, by, br.w, 3);
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2;
      ctx.strokeRect(br.x, br.y, br.w, br.h);
      // Posts
      ctx.fillStyle = '#c48f5a';
      ctx.fillRect(br.x + 2, br.y, 10, br.h);
      ctx.fillRect(br.x + br.w - 12, br.y, 10, br.h);
    });
    (zone.waterfalls || []).forEach(wf => {
      ctx.fillStyle = '#4ad4ff';
      ctx.fillRect(wf.x, wf.y, wf.w, wf.h);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < wf.h; i += 18) {
        const yy = wf.y + ((i + t * 90) % wf.h);
        ctx.fillRect(wf.x + 8, yy, wf.w - 16, 6);
      }
    });

    // Zone Portals
    (zone.portals || []).forEach(pt => {
      const col = pt.sky ? '#7ef0ff' : pt.cave ? '#d18cff' : '#ffd24d';
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4);
      ctx.beginPath(); ctx.ellipse(pt.x, pt.y, 38, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(pt.label, pt.x + 1, pt.y + 36);
      ctx.fillStyle = '#fff'; ctx.fillText(pt.label, pt.x, pt.y + 35);
      ctx.restore();
    });

    // Seal Gates
    window.KNG.SEAL_GATES.filter(g => g.zoneId === state.zoneId).forEach(gate => {
      drawShadow(ctx, gate.x, gate.y + 18, 56, 16);
      px(ctx, gate.x - 48, gate.y - 52, 96, 66, '#2b3242');
      ctx.strokeStyle = gate.color; ctx.lineWidth = 3;
      ctx.strokeRect(gate.x - 48, gate.y - 52, 96, 66);
      ctx.fillStyle = `rgba(0,0,0,0.6)`;
      ctx.fillRect(gate.x - 30, gate.y - 38, 60, 48);
      ctx.fillStyle = gate.color;
      ctx.globalAlpha = 0.4 + 0.25 * Math.sin(t * 3.5);
      ctx.fillRect(gate.x - 26, gate.y - 34, 52, 42);
      ctx.globalAlpha = 1;
      ctx.font = 'bold 11px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe994'; ctx.fillText('[E] ' + gate.name, gate.x, gate.y + 30);
    });

    // Zone boundary border
    ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, zone.width - 4, zone.height - 4);

    // Depth-sorted render list (structures, props, builds, chests, eggs, creatures, pets, peers, player)
    const drawList = [];

    (zone.structures || []).forEach(st => drawList.push({ y: st.y, fn: () => drawStructure(ctx, st, t) }));

    (state.props || []).forEach(p => {
      if (Math.abs(p.x - camX) > vw * 0.65 || Math.abs(p.y - camY) > vh * 0.65) return;
      drawList.push({
        y: p.y,
        fn: () => {
          drawShadow(ctx, p.x, p.y + 16, p.kind === 'rock' ? 20 : 18, 8);
          const spr = R.bakeTree(p.kind);
          const size = p.kind === 'bamboo' ? 68 : p.kind === 'rock' ? 48 : 74;
          ctx.drawImage(spr, p.x - size / 2, p.y - size + 24, size, size);
        }
      });
    });

    // Player-placed buildings
    (state.builds[state.zoneId] || []).forEach(b => {
      drawList.push({
        y: b.y,
        fn: () => {
          const def = window.KNG.BUILDABLES.find(x => x.id === b.type);
          if (!def) return;
          if (!def.walkable) drawShadow(ctx, b.x, b.y + 14, 22, 8);
          ctx.fillStyle = b.type === 'stone_wall' ? '#7b8799' : b.type === 'turret' ? '#3a6680' : '#8c5c32';
          ctx.fillRect(b.x - 20, b.y - 20, 40, 40);
          ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 20, b.y - 20, 40, 40);
          ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(def.icon, b.x, b.y + 1);
          ctx.textBaseline = 'alphabetic';
        }
      });
    });

    // Treasure Chests
    (state.chests || []).forEach(ch => {
      if (ch.zoneId !== state.zoneId) return;
      drawList.push({
        y: ch.y,
        fn: () => {
          drawShadow(ctx, ch.x, ch.y + 12, 18, 7);
          const spr = R.bakeChest(ch.tier, ch.opened);
          ctx.drawImage(spr, ch.x - 24, ch.y - 32, 48, 48);
          if (!ch.opened) {
            ctx.font = 'bold 10px Consolas, monospace'; ctx.textAlign = 'center';
            ctx.fillStyle = '#ffe566'; ctx.fillText('[E] Rương ' + ch.tier.toUpperCase(), ch.x, ch.y - 26);
          }
        }
      });
    });

    // Wild Stealable Eggs
    (state.eggs || []).forEach(eg => {
      if (eg.zoneId !== state.zoneId) return;
      drawList.push({
        y: eg.y,
        fn: () => {
          drawShadow(ctx, eg.x, eg.y + 8, 12, 5);
          ctx.fillStyle = eg.color || '#ffe9b8';
          ctx.beginPath(); ctx.ellipse(eg.x, eg.y - 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 2; ctx.stroke();
          ctx.font = 'bold 9px Consolas, monospace'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fff'; ctx.fillText('[E] Trứng', eg.x, eg.y - 20);
        }
      });
    });

    // Creatures & Super Bosses
    (state.entities || []).forEach(e => {
      if (e.dead) return;
      if (Math.abs(e.x - camX) > vw * 0.7 || Math.abs(e.y - camY) > vh * 0.7) return;
      drawList.push({
        y: e.y,
        fn: () => {
          const isAir = e.habitat === 'air';
          const bob = isAir ? Math.sin(t * 5 + e.x * 0.02) * 8 - 18 : Math.abs(Math.sin(t * 6 + e.seed)) * (e.moving ? 4 : 1);
          const sc = e.scale || 1;
          const sz = Math.round(54 * sc);
          drawShadow(ctx, e.x, e.y + 14 * sc, 20 * sc, 8 * sc, isAir ? 0.22 : 0.35);

          // Elemental glowing aura
          if (e.element && window.KNG.ELEMENTS[e.element] && !lowFx) {
            const el = window.KNG.ELEMENTS[e.element];
            ctx.fillStyle = el.glow;
            ctx.beginPath(); ctx.arc(e.x, e.y - 8 + bob, sz * 0.52, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = el.color; ctx.lineWidth = 2; ctx.stroke();
          }

          ctx.save();
          ctx.translate(e.x, e.y - sz * 0.42 + bob);
          if (e.faceX < 0) ctx.scale(-1, 1);
          const spr = R.bakeCreature(e.spec);
          ctx.drawImage(spr, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();

          const stText = e.sleeping ? '💤 NGỦ (E: Cho ăn)' : e.hackable ? '⚡ EMP (E: Hack)' : e.isBaby ? '🍼 [Non]' : (e.element ? window.KNG.ELEMENTS[e.element].icon : '');
          drawNameplate(ctx, e.x, e.y - sz * 0.8 + bob, e.lv, e.name, e.hp, e.maxHp, {
            wide: e.isBoss,
            nameColor: e.isBoss ? '#ff8a5b' : e.mecha ? '#78f4ff' : e.isBaby ? '#a8ffad' : '#fff',
            barColor: e.isBoss ? '#ff512b' : null,
            torpor: e.torpor,
            emp: e.emp,
            statusText: stText
          });
        }
      });
    });

    // Active Companion Pet
    if (state.activePet && !state.mounted) {
      const pet = state.activePet;
      drawList.push({
        y: pet.y,
        fn: () => {
          const spec = window.KNG.CREATURE_MAP[pet.creatureId];
          if (!spec) return;
          drawShadow(ctx, pet.x, pet.y + 12, 16, 7);
          const spr = R.bakeCreature(spec);
          ctx.drawImage(spr, pet.x - 24, pet.y - 38, 48, 48);
          drawNameplate(ctx, pet.x, pet.y - 38, pet.lv, pet.name, pet.hp, pet.maxHp, { nameColor: '#7cffb2', barColor: '#42e88a' });
        }
      });
    }

    // Remote Multiplayer Peers
    Object.values(state.peers || {}).forEach(peer => {
      if (peer.zoneId !== state.zoneId) return;
      drawList.push({
        y: peer.y,
        fn: () => {
          const h = window.KNG.HEROES.find(x => x.id === peer.heroId) || window.KNG.HEROES[0];
          drawShadow(ctx, peer.x, peer.y + 12, 15, 7);
          ctx.drawImage(R.bakeHero(h), peer.x - 24, peer.y - 40, 48, 48);
          drawNameplate(ctx, peer.x, peer.y - 40, peer.lv || 1, peer.name || 'Đồng đội', peer.hp || 100, peer.maxHp || 100, { nameColor: '#75f4ff', barColor: '#2ae8ff' });
        }
      });
    });

    // Local Player (with Mount & Flight elevation)
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    drawList.push({
      y: p.y,
      fn: () => {
        const flyOff = state.flying ? -36 - Math.sin(t * 5) * 5 : 0;
        drawShadow(ctx, p.x, p.y + 12, state.flying ? 20 : 15, state.flying ? 8 : 7, state.flying ? 0.2 : 0.36);

        // Shield aura
        if (p.shield > 0) {
          ctx.strokeStyle = '#2ae8ff'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(p.x, p.y - 12 + flyOff, 28, 0, Math.PI * 2); ctx.stroke();
        }

        // Riding Mount beneath player
        if (state.mounted && state.activePet) {
          const mspec = window.KNG.CREATURE_MAP[state.activePet.creatureId];
          if (mspec) {
            ctx.save();
            ctx.translate(p.x, p.y - 6 + flyOff);
            if (p.faceX < 0) ctx.scale(-1, 1);
            ctx.drawImage(R.bakeCreature(mspec), -30, -28, 60, 60);
            ctx.restore();
          }
        }

        // Hero sprite (CC0 real PNG if loaded, else 32x32 HD Pixel Matrix)
        ctx.save();
        ctx.translate(p.x, p.y - 16 + flyOff + (state.mounted ? -14 : 0));
        if (p.faceX < 0) ctx.scale(-1, 1);
        const ext = hero.spriteKey && R.assets[hero.spriteKey];
        if (ext && ext.complete && ext.naturalWidth >= 64) {
          const frameRow = (Math.abs(p.vx) > 5 || Math.abs(p.vy) > 5) ? (Math.floor(t * 8) % 4) : 0;
          ctx.drawImage(ext, 0, frameRow * 16, 16, 16, -24, -26, 48, 48);
        } else {
          ctx.drawImage(R.bakeHero(hero), -24, -26, 48, 48);
        }
        ctx.restore();

        // Overhead Player Nameplate
        drawNameplate(ctx, p.x, p.y - 42 + flyOff + (state.mounted ? -14 : 0), p.lv, p.name, p.hp, p.maxHp, {
          nameColor: '#ffe875', barColor: '#42e88a'
        });
      }
    });

    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(item => item.fn());

    // Projectiles
    (state.projectiles || []).forEach(pr => {
      ctx.fillStyle = pr.color || '#ffe866';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius || 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0b0d12'; ctx.lineWidth = 1.5; ctx.stroke();
    });

    // Slash / FX rings
    (state.fx || []).forEach(fx => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
      ctx.strokeStyle = fx.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r * (1.2 - fx.life / fx.maxLife * 0.6), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    // Floating Damage / Loot text
    (state.floaters || []).forEach(fl => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.font = 'bold 13px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
      ctx.fillStyle = fl.color || '#fff'; ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    });

    // Build preview cursor
    if (state.buildMode && state.mouseWorld) {
      ctx.strokeStyle = '#ffe666'; ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(state.mouseWorld.x / 40) * 40 - 20, Math.round(state.mouseWorld.y / 40) * 40 - 20, 40, 40);
    }

    ctx.restore();
  };

  R.renderMinimap = function(canvas, state) {
    if (!canvas) return;
    const zone = window.KNG.ZONES[state.zoneId];
    if (!zone) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const sx = w / zone.width, sy = h / zone.height;

    ctx.fillStyle = zone.isSky ? '#2d68bd' : zone.bgAlt;
    ctx.fillRect(0, 0, w, h);

    if (zone.islands) {
      ctx.fillStyle = '#5eb054';
      zone.islands.forEach(i => ctx.fillRect(i.x * sx, i.y * sy, i.w * sx, i.h * sy));
    }
    ctx.fillStyle = zone.waterColor;
    (zone.rivers || []).forEach(r => ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy));
    ctx.fillStyle = '#8c5d32';
    (zone.bridges || []).forEach(b => ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy));

    // Portals
    ctx.fillStyle = '#ffe44a';
    (zone.portals || []).forEach(p => ctx.fillRect(p.x * sx - 2, p.y * sy - 2, 5, 5));
    // Chests
    ctx.fillStyle = '#ff9d2e';
    (state.chests || []).forEach(c => { if (c.zoneId === state.zoneId && !c.opened) ctx.fillRect(c.x * sx - 1, c.y * sy - 1, 3, 3); });
    // Enemies
    ctx.fillStyle = '#ff4a4a';
    (state.entities || []).forEach(e => { if (!e.dead) ctx.fillRect(e.x * sx - 1, e.y * sy - 1, e.isBoss ? 5 : 2, e.isBoss ? 5 : 2); });
    // Peers
    ctx.fillStyle = '#2ae8ff';
    Object.values(state.peers || {}).forEach(pr => { if (pr.zoneId === state.zoneId) ctx.fillRect(pr.x * sx - 2, pr.y * sy - 2, 4, 4); });
    // Player dot
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(state.player.x * sx - 2, state.player.y * sy - 2, 5, 5);
  };

  window.KNG.Render = R;
})();
