/**
 * ============================================================================
 * HỆ THỐNG LỚP GIÁP MẶC TRỰC TIẾP TRÊN NGƯỜI & ĐỒ LẶN (11 BỘ GIÁP)
 * File: js/models/model_armors.js (Đợt 2/3)
 * ----------------------------------------------------------------------------
 * Khớp 100% ID giáp trong data/items.js (window.KNG.ARMORS):
 *  - Cơ bản & Thủ công (4): armor_cloth, armor_hide, armor_fur, armor_chitin
 *  - Chuyên dụng & Kim khí (3): diving_suit, armor_steel, armor_quantum
 *  - Huyền Thoại Boss (4): armor_arachne, armor_wendigo, armor_leviathan, armor_aether
 *
 * Cơ chế hoạt động:
 *  - Phủ trực tiếp lên khung xương chung (rig) của cả 4 Tướng ở mọi tư thế & 4 hướng.
 *  - Tự động bake vào Lazy Offscreen Sprite Sheet Cache (1 lần khi đổi giáp -> 120FPS+).
 *  - Lớp mạch năng lượng/kính sáng vẽ ở bước drawEmissive (sau viền 1px) cực sắc nét.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const Engine = global.KNG && global.KNG.HeroEngine;
  if (!Engine) return;

  /**
   * Hàm tiện ích vẽ bộ giáp chuẩn lên khung xương chung (rig)
   * Hỗ trợ đầy đủ: ngực, cầu vai, mũ/vương miện/kính, đai lưng, ống chân & cánh/bình O2 sau lưng.
   */
  function createArmorRenderer(cfg) {
    const c = cfg.colors;

    return {
      id: cfg.id,
      handlesDiveGear: !!cfg.handlesDiveGear,

      /** Lớp sau lưng: áo choàng giáp, bình O2, động cơ phản lực Aether */
      drawBack(ctx, rig, px) {
        if (rig.dead) return;
        const tx = rig.torsoX, ty = rig.torsoY, th = rig.torsoH;
        const isUp = rig.dir === 'up';
        const isSide = rig.isSide;
        const sway = rig.capeSway;

        // Bình dưỡng khí O2 hoặc động cơ phản lực (nhìn từ góc side khi không phải up)
        if (cfg.backType === 'scuba' && isSide && !rig.diving) {
          px.shadedRound(ctx, tx - 4, ty + 1, 5, 10, c.accL || '#ffe066', c.accM || '#d99e26', c.accD || '#8c5e0f');
          px.rect(ctx, tx - 3, ty, 3, 2, '#c8d6e5');
        } else if (cfg.backType === 'jetpack' && isSide && !rig.diving) {
          px.shadedRound(ctx, tx - 5, ty + 1, 6, 10, c.light, c.mid, c.dark);
          px.rect(ctx, tx - 4, ty + 9, 4, 2, c.glow || '#35f0ff');
        } else if (cfg.backType === 'fur_cape' && !isUp && !rig.diving) {
          if (isSide) {
            px.shadedRound(ctx, tx - 5 + sway, ty + 1, 6, th + 2, c.light, c.mid, c.dark);
          } else {
            px.shadedRound(ctx, tx - 3, ty + 1, 18, th + 1, c.mid, c.dark, c.dark);
          }
        }
      },

      /** Lớp phủ chính lên thân, cầu vai, mũ/kính, găng & ống chân */
      drawFront(ctx, rig, px) {
        const hx = rig.headX, hy = rig.headY;
        const tx = rig.torsoX, ty = rig.torsoY, th = rig.torsoH;
        const isUp = rig.dir === 'up';
        const isSide = rig.isSide;

        // 1) Tư thế gục (dead): phủ giáp ngực & vai nằm ngang
        if (rig.dead) {
          px.shadedRound(ctx, 18, 35, 12, 8, c.light, c.mid, c.dark);
          if (c.trim) px.hline(ctx, 19, 36, 10, c.trim);
          return;
        }

        // 2) Tư thế lặn nằm ngang (dive - góc nghiêng)
        if (rig.diving && isSide) {
          px.shadedRound(ctx, 18, 21, 11, 8, c.light, c.mid, c.dark);
          if (c.trim) px.hline(ctx, 19, 22, 9, c.trim);
          if (cfg.backType === 'scuba' || cfg.backType === 'jetpack') {
            px.shadedRound(ctx, 15, 16, 11, 5, c.accL || c.light, c.accM || c.mid, c.accD || c.dark);
            px.rect(ctx, 25, 17, 2, 3, '#d6e4f0');
          }
          if (cfg.headType === 'dive_helm' || cfg.headType === 'visor' || cfg.headType === 'aether_helm') {
            px.shadedRound(ctx, 27, 15, 10, 10, c.light, c.mid, c.dark);
            px.rect(ctx, 33, 18, 4, 4, '#132436');
            px.rect(ctx, 34, 19, 3, 2, c.glow || '#5ef7ff');
          }
          return;
        }

        // 3) GIÁP NGỰC & LƯNG (TORSO OVERLAY)
        if (isSide) {
          px.shadedRound(ctx, tx, ty + 1, 10, th - 2, c.light, c.mid, c.dark);
          if (c.trim) {
            px.hline(ctx, tx + 1, ty + 1, 8, c.trim);
            px.hline(ctx, tx + 1, ty + th - 3, 8, c.trim);
          }
          // Cầu vai bên
          if (cfg.pauldrons) {
            px.shadedRound(ctx, tx + 1, ty - 1, 6, 5, c.spec || c.light, c.light, c.dark);
            if (cfg.spikes) {
              px.rect(ctx, tx + 2, ty - 3, 2, 2, c.trim || c.light);
            }
          }
          // Giáp ống chân / ủng nếu không bơi
          if (!rig.swimming && cfg.greaves) {
            if (rig.riding) {
              px.shadedBox(ctx, 26, rig.hipY + 3, 4, 5, c.light, c.mid, c.dark);
            } else {
              px.shadedBox(ctx, 23 + rig.legLX, rig.hipY + 4 + rig.legLY, 5, 5, c.light, c.mid, c.dark);
            }
          }
        } else if (isUp) {
          // Phủ giáp lưng
          px.shadedRound(ctx, tx - 1, ty + 1, 14, th - 1, c.light, c.mid, c.dark);
          if (c.trim) px.hline(ctx, tx, ty + th - 2, 12, c.trim);

          // Cầu vai sau
          if (cfg.pauldrons) {
            px.shadedRound(ctx, tx - 3, ty - 1, 5, 5, c.spec || c.light, c.light, c.dark);
            px.shadedRound(ctx, tx + 10, ty - 1, 5, 5, c.spec || c.light, c.light, c.dark);
            if (cfg.spikes) {
              px.rect(ctx, tx - 3, ty - 3, 2, 2, c.trim || c.light);
              px.rect(ctx, tx + 13, ty - 3, 2, 2, c.trim || c.light);
            }
          }
          // Bình O2 đôi / Động cơ phản lực trên lưng
          if (cfg.backType === 'scuba') {
            px.shadedRound(ctx, tx + 1, ty + 1, 4, 10, c.accL || '#ffe066', c.accM || '#d99e26', c.accD || '#8c5e0f');
            px.shadedRound(ctx, tx + 7, ty + 1, 4, 10, c.accL || '#ffe066', c.accM || '#d99e26', c.accD || '#8c5e0f');
            px.hline(ctx, tx + 2, ty, 8, '#d6e4f0');
          } else if (cfg.backType === 'jetpack') {
            px.shadedRound(ctx, tx + 1, ty + 1, 10, 9, c.light, c.mid, c.dark);
            px.rect(ctx, tx + 2, ty + 9, 3, 2, c.glow || '#35f0ff');
            px.rect(ctx, tx + 7, ty + 9, 3, 2, c.glow || '#35f0ff');
            if (cfg.wings) {
              px.shadedBox(ctx, tx - 4, ty + 1, 4, 3, c.trim || c.light, c.mid, c.dark);
              px.shadedBox(ctx, tx + 12, ty + 1, 4, 3, c.trim || c.light, c.mid, c.dark);
            }
          }
          // Giáp ống chân sau
          if (!rig.swimming && cfg.greaves && !rig.riding) {
            px.shadedBox(ctx, 19, rig.hipY + 5 + rig.legLY, 4, 5, c.light, c.mid, c.dark);
            px.shadedBox(ctx, 25, rig.hipY + 5 + rig.legRY, 4, 5, c.light, c.mid, c.dark);
          }
        } else {
          // GÓC CHÍNH DIỆN (down)
          px.shadedRound(ctx, tx - 1, ty + 1, 14, th - 1, c.light, c.mid, c.dark);
          // Cổ áo / viền lông / viền giáp
          if (cfg.furCollar) {
            px.shadedRound(ctx, tx - 2, ty - 1, 16, 4, c.trim || '#f5efe6', c.light, c.mid);
          } else if (c.trim) {
            px.hline(ctx, tx, ty + 1, 12, c.trim);
          }
          // Hoa văn ngực giáp theo từng tier
          if (cfg.chestStyle === 'stitch') {
            px.line(ctx, tx + 2, ty + 2, tx + 9, ty + th - 3, c.trim);
          } else if (cfg.chestStyle === 'plates') {
            px.hline(ctx, tx + 1, ty + 4, 10, c.dark);
            px.hline(ctx, tx + 2, ty + 7, 8, c.dark);
          } else if (cfg.chestStyle === 'core') {
            px.rect(ctx, tx + 4, ty + 3, 4, 4, '#111d2b');
            px.rect(ctx, tx + 5, ty + 4, 2, 2, c.glow || '#35f0ff');
          } else if (cfg.chestStyle === 'web') {
            px.line(ctx, tx + 1, ty + 2, tx + 10, ty + 8, c.trim);
            px.line(ctx, tx + 10, ty + 2, tx + 1, ty + 8, c.trim);
          }

          // Thắt lưng giáp
          px.rect(ctx, tx - 1, ty + th - 3, 14, 2, c.dark);
          if (c.trim) px.rect(ctx, tx + 5, ty + th - 3, 2, 2, c.trim);

          // Cầu vai trước
          if (cfg.pauldrons) {
            px.shadedRound(ctx, tx - 4, ty - 1, 5, 5, c.spec || c.light, c.light, c.dark);
            px.shadedRound(ctx, tx + 11, ty - 1, 5, 5, c.spec || c.light, c.light, c.dark);
            if (cfg.spikes) {
              px.rect(ctx, tx - 4, ty - 3, 2, 2, c.trim || c.light);
              px.rect(ctx, tx + 14, ty - 3, 2, 2, c.trim || c.light);
            }
          }
          // Giáp ống chân / đầu gối trước
          if (!rig.swimming && cfg.greaves) {
            if (rig.riding) {
              px.shadedBox(ctx, 15, rig.hipY + 3, 4, 5, c.light, c.mid, c.dark);
              px.shadedBox(ctx, 29, rig.hipY + 3, 4, 5, c.light, c.mid, c.dark);
            } else {
              px.shadedBox(ctx, 19, rig.hipY + 5 + rig.legLY, 4, 5, c.light, c.mid, c.dark);
              px.shadedBox(ctx, 25, rig.hipY + 5 + rig.legRY, 4, 5, c.light, c.mid, c.dark);
              if (c.trim) {
                px.hline(ctx, 19, rig.hipY + 5 + rig.legLY, 4, c.trim);
                px.hline(ctx, 25, rig.hipY + 5 + rig.legRY, 4, c.trim);
              }
            }
          }
        }

        // 4) MŨ / KÍNH LẶN / MẶT NẠ GIÁP (HEAD OVERLAY)
        if (!cfg.headType) return;

        if (cfg.headType === 'fur_hood') {
          if (isUp) {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 11, c.light, c.mid, c.dark);
          } else if (isSide) {
            px.shadedRound(ctx, hx - 1, hy - 1, 11, 5, c.light, c.mid, c.dark);
            px.shadedBox(ctx, hx - 2, hy + 2, 4, 7, c.light, c.mid, c.dark);
          } else {
            px.shadedRound(ctx, hx - 1, hy - 2, 14, 5, c.trim || c.light, c.light, c.mid);
            px.rect(ctx, hx - 1, hy + 2, 2, 5, c.mid);
            px.rect(ctx, hx + 11, hy + 2, 2, 5, c.mid);
          }
        } else if (cfg.headType === 'crown_horns') {
          // Vương miện băng/sừng (Wendigo)
          if (isSide) {
            px.hline(ctx, hx, hy + 2, 10, c.trim || c.light);
            px.line(ctx, hx + 4, hy + 1, hx + 1, hy - 4, c.glow || '#8ff0ff');
            px.line(ctx, hx + 5, hy + 1, hx + 2, hy - 4, '#ffffff');
          } else {
            px.hline(ctx, hx, hy + 2, 12, c.trim || c.light);
            px.line(ctx, hx + 1, hy + 2, hx - 2, hy - 4, c.glow || '#8ff0ff');
            px.line(ctx, hx + 10, hy + 2, hx + 13, hy - 4, c.glow || '#8ff0ff');
            px.rect(ctx, hx + 5, hy, 2, 3, '#ffffff');
          }
        } else if (cfg.headType === 'spider_visor') {
          // Mũ trùm Arachne lộ 4 mắt nhện phát quang xanh độc
          if (isUp) {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 11, c.light, c.mid, c.dark);
          } else if (isSide) {
            px.shadedRound(ctx, hx - 1, hy - 1, 12, 5, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 7, hy + 2, 3, 2, '#111a14');
          } else {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 1, hy + 2, 10, 2, '#111a14');
          }
        } else if (cfg.headType === 'dive_helm') {
          // Mũ lặn hải triều / Leviathan có kính lớn trong suốt
          if (isUp) {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 12, c.light, c.mid, c.dark);
            if (c.trim) px.hline(ctx, hx, hy + 4, 12, c.trim);
          } else if (isSide) {
            px.shadedRound(ctx, hx - 1, hy - 1, 12, 12, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 6, hy + 3, 5, 5, '#102436');
            px.rect(ctx, hx + 7, hy + 4, 4, 3, c.glow || '#6df7ff');
          } else {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 12, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 1, hy + 3, 10, 5, '#102436');
            px.rect(ctx, hx + 2, hy + 4, 8, 3, c.glow || '#6df7ff');
            px.hline(ctx, hx + 3, hy + 4, 3, '#ffffff');
          }
        } else if (cfg.headType === 'visor' || cfg.headType === 'aether_helm') {
          // Mũ giáp Quang Tử / Cơ Khí Aether siêu ngầu
          if (isUp) {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 12, c.light, c.mid, c.dark);
            px.vline(ctx, hx + 5, hy, 10, c.trim || c.light);
          } else if (isSide) {
            px.shadedRound(ctx, hx - 1, hy - 1, 12, 12, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 6, hy + 4, 5, 3, '#0b1826');
            if (cfg.headType === 'aether_helm') {
              px.line(ctx, hx + 2, hy + 1, hx - 2, hy - 3, c.trim || '#ffe28a');
            }
          } else {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 12, c.light, c.mid, c.dark);
            px.rect(ctx, hx + 1, hy + 4, 10, 3, '#0b1826');
            if (cfg.headType === 'aether_helm') {
              px.line(ctx, hx + 1, hy + 1, hx - 2, hy - 3, c.trim || '#ffe28a');
              px.line(ctx, hx + 10, hy + 1, hx + 13, hy - 3, c.trim || '#ffe28a');
            }
          }
        } else if (cfg.headType === 'steel_helm') {
          // Mũ chiến binh thép mở mặt (giữ nguyên mắt biểu cảm của tướng!)
          if (isUp) {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 11, c.spec || c.light, c.mid, c.dark);
          } else if (isSide) {
            px.shadedRound(ctx, hx - 1, hy - 1, 12, 5, c.spec || c.light, c.mid, c.dark);
            px.shadedBox(ctx, hx - 1, hy + 3, 4, 6, c.light, c.mid, c.dark);
          } else {
            px.shadedRound(ctx, hx - 1, hy - 1, 14, 5, c.spec || c.light, c.mid, c.dark);
            px.rect(ctx, hx - 1, hy + 3, 2, 5, c.mid);
            px.rect(ctx, hx + 11, hy + 3, 2, 5, c.mid);
            px.rect(ctx, hx + 5, hy + 2, 2, 3, c.spec || c.light); // Sống mũi giáp
          }
        }
      },

      /** Lớp mạch năng lượng / đèn lặn phát sáng vẽ SAU viền 1px (0% shadowBlur) */
      drawEmissive(ctx, rig, px) {
        if (!c.glow || rig.dead) return;
        const hx = rig.headX, hy = rig.headY;
        const tx = rig.torsoX, ty = rig.torsoY;
        const isUp = rig.dir === 'up';
        const isSide = rig.isSide;

        if (rig.diving && isSide) {
          px.rect(ctx, 21, 24, 5, 1, c.glow);
          return;
        }

        if (cfg.emissiveStyle === 'spider') {
          if (!isUp) {
            if (isSide) {
              px.dot(ctx, hx + 8, hy + 2, c.glow);
              px.dot(ctx, hx + 10, hy + 2, '#e6ff99');
            } else {
              px.dot(ctx, hx + 2, hy + 2, c.glow);
              px.dot(ctx, hx + 4, hy + 2, '#e6ff99');
              px.dot(ctx, hx + 7, hy + 2, '#e6ff99');
              px.dot(ctx, hx + 9, hy + 2, c.glow);
            }
          }
          px.dot(ctx, tx + 5, ty + 4, c.glow);
        } else if (cfg.emissiveStyle === 'frost') {
          px.rect(ctx, tx + 5, ty + 4, 2, 2, c.glow);
          px.dot(ctx, tx + 5, ty + 4, '#ffffff');
        } else if (cfg.emissiveStyle === 'visor_core') {
          if (!isUp) {
            if (isSide) {
              px.hline(ctx, hx + 7, hy + 5, 4, c.glow);
              px.dot(ctx, hx + 9, hy + 5, '#ffffff');
            } else {
              px.hline(ctx, hx + 2, hy + 5, 8, c.glow);
              px.hline(ctx, hx + 4, hy + 5, 4, '#ffffff');
            }
          }
          if (isUp) {
            px.rect(ctx, tx + 3, ty + 4, 6, 2, c.glow);
          } else if (isSide) {
            px.rect(ctx, tx + 6, ty + 4, 2, 3, c.glow);
          } else {
            px.rect(ctx, tx + 5, ty + 4, 2, 2, c.glow);
            px.dot(ctx, tx + 5, ty + 4, '#ffffff');
            // Mạch năng lượng trên 2 cầu vai
            px.dot(ctx, tx - 2, ty + 1, c.glow);
            px.dot(ctx, tx + 13, ty + 1, c.glow);
          }
        }
      }
    };
  }

  // ==========================================================================
  // ĐĂNG KÝ TRỌN BỘ 11 BỘ GIÁP TRONG data/items.js
  // ==========================================================================
  const ARMOR_SPECS = [
    // 1. Giáp Vải Thô (Đồ Đá)
    {
      id: 'armor_cloth',
      colors: { dark: '#8c7a5e', mid: '#bfa988', light: '#e0d0b4', trim: '#70583c' },
      chestStyle: 'stitch',
      pauldrons: false,
      greaves: false
    },
    // 2. Giáp Da Thú (Đồ Đá)
    {
      id: 'armor_hide',
      colors: { dark: '#5e391c', mid: '#8f5930', light: '#bd7c4a', trim: '#e6d4b3' },
      chestStyle: 'stitch',
      pauldrons: true,
      greaves: true
    },
    // 3. Giáp Lông Thú (Kim Khí)
    {
      id: 'armor_fur',
      colors: { dark: '#8a7459', mid: '#bda586', light: '#e3d1b8', trim: '#fff7eb' },
      backType: 'fur_cape',
      furCollar: true,
      headType: 'fur_hood',
      pauldrons: true,
      greaves: true
    },
    // 4. Giáp Vỏ Cứng Chitin (Kim Khí)
    {
      id: 'armor_chitin',
      colors: { dark: '#3c5954', mid: '#5f8780', light: '#8cb8b0', spec: '#c4e6df', trim: '#e8deb5' },
      chestStyle: 'plates',
      pauldrons: true,
      spikes: true,
      greaves: true
    },
    // 5. Bộ Đồ Lặn Hải Triều (Kim Khí — Có bình O2 & kính lặn)
    {
      id: 'diving_suit',
      handlesDiveGear: true,
      colors: {
        dark: '#0f4769', mid: '#1b78ab', light: '#35b4e8', spec: '#8ae8ff',
        trim: '#ffd24d', glow: '#75f8ff',
        accD: '#8c5e0f', accM: '#d99e26', accL: '#ffe066'
      },
      backType: 'scuba',
      headType: 'dive_helm',
      chestStyle: 'core',
      pauldrons: false,
      greaves: true,
      emissiveStyle: 'visor_core'
    },
    // 6. Giáp Thép (Hỏa Lực)
    {
      id: 'armor_steel',
      colors: { dark: '#4c5d70', mid: '#7b91a8', light: '#adc2d9', spec: '#e3eef7', trim: '#d9a441' },
      headType: 'steel_helm',
      chestStyle: 'plates',
      pauldrons: true,
      greaves: true
    },
    // 7. Giáp Phản Lực Quang Tử (Quang Tử — Có jetpack & mạch sáng cyan)
    {
      id: 'armor_quantum',
      handlesDiveGear: true,
      colors: { dark: '#1a2b42', mid: '#2d496e', light: '#4e78ab', spec: '#9ed2ff', trim: '#35f0ff', glow: '#35f0ff' },
      backType: 'jetpack',
      headType: 'visor',
      chestStyle: 'core',
      pauldrons: true,
      greaves: true,
      emissiveStyle: 'visor_core'
    },
    // 8. Giáp Boss Arachne — Giáp Tơ Bóng Đêm
    {
      id: 'armor_arachne',
      colors: { dark: '#1c1429', mid: '#34244d', light: '#573d80', spec: '#8563bd', trim: '#5ec934', glow: '#8cff4a' },
      headType: 'spider_visor',
      chestStyle: 'web',
      pauldrons: true,
      spikes: true,
      greaves: true,
      emissiveStyle: 'spider'
    },
    // 9. Giáp Boss Wendigo — Giáp Lông Bão Tuyết
    {
      id: 'armor_wendigo',
      colors: { dark: '#3c6e8a', mid: '#6ba8c9', light: '#b5e8ff', spec: '#eefaff', trim: '#ffffff', glow: '#7ef5ff' },
      backType: 'fur_cape',
      furCollar: true,
      headType: 'crown_horns',
      chestStyle: 'core',
      pauldrons: true,
      spikes: true,
      greaves: true,
      emissiveStyle: 'frost'
    },
    // 10. Giáp Boss Leviathan — Bộ Giáp Thâm Hải Áp Suất Cao
    {
      id: 'armor_leviathan',
      handlesDiveGear: true,
      colors: {
        dark: '#0b2b4a', mid: '#165587', light: '#2889c9', spec: '#6fd3ff',
        trim: '#36f5ff', glow: '#36f5ff',
        accD: '#0d3d5c', accM: '#1b6d9e', accL: '#52d6ff'
      },
      backType: 'scuba',
      headType: 'dive_helm',
      chestStyle: 'core',
      pauldrons: true,
      greaves: true,
      emissiveStyle: 'visor_core'
    },
    // 11. Giáp Boss Chronos Prime — Giáp Cơ Khí Trợ Lực Aether
    {
      id: 'armor_aether',
      handlesDiveGear: true,
      colors: { dark: '#171d2b', mid: '#2c3852', light: '#4e628a', spec: '#a6c1eb', trim: '#ffe066', glow: '#00f7ff' },
      backType: 'jetpack',
      wings: true,
      headType: 'aether_helm',
      chestStyle: 'core',
      pauldrons: true,
      spikes: true,
      greaves: true,
      emissiveStyle: 'visor_core'
    }
  ];

  for (let i = 0; i < ARMOR_SPECS.length; i++) {
    const spec = ARMOR_SPECS[i];
    Engine.registerArmor(spec.id, createArmorRenderer(spec));
  }
})(typeof window !== 'undefined' ? window : globalThis);