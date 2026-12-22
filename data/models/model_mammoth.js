/**
 * Kỷ Nguyên Hoang Dã: Ký Ức Thép — Model Nâng Cấp #17 (Cuối Đợt 3)
 * Loài: Voi Ma Mút (id: 'mammoth') — Hệ Cạn | Tier 3 (Giant Apex AOE, Tank Tuyết & Farm Gỗ Khổng Lồ)
 * Đặt file tại: data/models/model_mammoth.js
 *
 * Đặc tả HD Pixel Art (Mobile-First 16:9, chuẩn Engine v2 không aura tròn):
 * - Grid gốc: 56x56 px (Tier 3 Giant Apex) | 4 hướng x 6 frame cốt lõi -> 336x224px Offscreen Sheet (~300KB RAM).
 * - Silhouette đặc trưng: **Cặp ngà cong vút khổng lồ (+15% vũ khí)** màu ngà kem (#fff0d1), **chỏm đầu vòm cao
 *   cùng sống lưng dốc phủ lớp lông nâu gụ xù dày tầng (#7a543e)** có diềm lông rủ dọc hông bụng, vòi dài linh hoạt
 *   và 4 chân cột khổng lồ, viền đen 1px sắc nét nổi bật uy nghiêm trên màn hình 6 inch.
 * - Chi tiết giới tính: Con Đực (♂) cặp ngà dài cong vút vượt trội + chỏm vòm đầu dựng cao bề thế;
 *   Con Cái (♀) ngà thon gọn hơn, chỏm đầu tròn mượt và diềm lông bụng dày.
 * - Tư thế attack: Dựng cao vòi gầm vang (canRoar) và hất quét cặp ngà AOE diện rộng kèm vệt sáng đầu ngà.
 * - Đầy đủ touchRadius (52px), headAnchor, saddleAnchor, mouthAnchor & muzzleAnchor 4 hướng.
 */
(function () {
  'use strict';

  window.CUSTOM_CREATURE_MODELS = window.CUSTOM_CREATURE_MODELS || {};

  const MAMMOTH_MODEL = {
    id: 'mammoth',
    name: 'Voi Ma Mút',
    habitat: 'land',
    frameW: 56,
    frameH: 56,
    displayW: 84,
    displayH: 84,
    frames: ['idle_a', 'idle_b', 'walk_a', 'walk_b', 'attack', 'ko_down'],

    // Hỗ trợ cảm ứng Mobile (Tier 3 Giant Apex thân rất lớn, bán kính chạm rộng ~24%)
    touchRadius: 52,

    // Điểm neo chuẩn 4 hướng (tính từ chân/tâm gốc entity.x, entity.y)
    headAnchor: {
      down:  { x: 0,   y: -44 },
      up:    { x: 0,   y: -44 },
      left:  { x: -22, y: -40 },
      right: { x: 22,  y: -40 }
    },
    // Điểm yên cưỡi trên bướu vai rộng ngay sau chỏm đầu vòm chuẩn 4 hướng
    saddleAnchor: {
      down:  { x: 0,  y: -36 },
      up:    { x: 0,  y: -36 },
      left:  { x: 3,  y: -36 },
      right: { x: -3, y: -36 }
    },
    mouthAnchor: {
      down:  { x: 0,   y: -22 },
      up:    { x: 0,   y: -34 },
      left:  { x: -31, y: -23 },
      right: { x: 31,  y: -23 }
    },
    // Khai báo muzzleAnchor đồng bộ cho game.js khi bắn chiêu đặc biệt / nguyên tố từ đầu vòi/miệng
    muzzleAnchor: {
      down:  { x: 0,   y: -18 },
      up:    { x: 0,   y: -36 },
      left:  { x: -34, y: -22 },
      right: { x: 34,  y: -22 }
    },

    /**
     * Vẽ 1 frame vào cell 56x56 (outline 1px được ModelEngine tự động bọc ngoài)
     */
    drawFrame(ctx, dir, frameName, pal, px) {
      const fur = pal.base;           // Nâu gụ lông xù (#7a543e hoặc màu đột biến/nguyên tố)
      const furD = pal.dark;          // Bóng tầng lông đậm
      const furDeep = pal.deep;       // Chân xa & khe lông tối sâu
      const furL = pal.light;         // Highlight chỏm đầu & bờm vai phủ sương
      const belly = pal.belly;        // Lớp lông bụng sáng ấm
      const tusk = pal.accent;        // Ngà khổng lồ màu kem (#fff0d1)
      const tuskD = pal.accentDark;   // Gốc ngà đậm chắc
      const tuskL = '#ffffff';        // Mũi ngà bóng sắc
      const hoof = '#2e241f';         // Móng cột tối
      const isMale = pal.gender !== 'female';

      const isBlink = frameName === 'idle_b';
      const isWalkA = frameName === 'walk_a';
      const isWalkB = frameName === 'walk_b';
      const isAtk = frameName === 'attack';
      const isKO = frameName === 'ko_down';

      // ========= 1. TRẠNG THÁI XỈU / CHẾT (KO_DOWN) =========
      // Đổ sụp nghiêng hẳn sang bên, 4 chân cột duỗi ngang, vòi bệt đất, cặp ngà cong nằm ngang, mắt nhắm >
      if (isKO) {
        if (dir === 'left') {
          ctx.translate(56, 0);
          ctx.scale(-1, 1);
        }
        // Đuôi chùm lông nhỏ bên trái
        px(ctx, 3, 35, 6, 4, furD);
        px(ctx, 2, 37, 3, 3, furDeep);

        // 4 chân cột khổng lồ duỗi ngang sát đất
        px(ctx, 10, 41, 10, 6, furD);
        px(ctx, 18, 43, 4, 4, hoof);
        px(ctx, 24, 41, 10, 6, furD);
        px(ctx, 32, 43, 4, 4, hoof);

        // Thân phủ lông xù khổng lồ nằm nghiêng
        px(ctx, 8, 22, 28, 20, fur);
        px(ctx, 13, 19, 19, 5, furL); // Bướu vai cao
        // Các tầng tua lông rủ ngang
        px(ctx, 11, 38, 6, 4, furD);
        px(ctx, 19, 38, 6, 4, furD);
        px(ctx, 27, 38, 6, 4, furD);
        px(ctx, 15, 25, 3, 9, furD);
        px(ctx, 24, 24, 3, 10, furD);

        // Chỏm đầu vòm gục sang phải
        px(ctx, 32, 23, 13, 15, fur);
        px(ctx, 35, 21, 8, 4, furL);
        px(ctx, 31, 27, 4, 6, furD); // Tai nhỏ phủ lông

        // Vòi dài duỗi bệt trên đất
        px(ctx, 43, 32, 9, 5, furD);
        px(ctx, 49, 35, 5, 4, fur);

        // Cặp ngà cong khổng lồ chĩa ngang
        const koTuskLen = isMale ? 11 : 8;
        px(ctx, 40, 29, koTuskLen, 4, tusk);
        px(ctx, 43, 27, Math.max(4, koTuskLen - 3), 3, tuskL);

        // Mắt nhắm chữ > rõ nét
        px(ctx, 36, 28, 2, 1, '#12141c');
        px(ctx, 38, 29, 1, 1, '#12141c');
        px(ctx, 36, 30, 2, 1, '#12141c');
        return;
      }

      // ========= 2. HƯỚNG CHÍNH DIỆN (DOWN) =========
      if (dir === 'down') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
        const atkLift = isAtk ? -3 : 0; // Nhổm đầu vươn vòi & hất cặp ngà AOE!

        // Hai chân sau tối phía sau
        px(ctx, 12, 34 + bobY + legR * 0.5, 8, 14, furDeep);
        px(ctx, 36, 34 + bobY + legL * 0.5, 8, 14, furDeep);

        // Thân rộng đồ sộ & diềm lông rủ dày
        px(ctx, 10, 17 + bobY, 36, 21, fur);
        px(ctx, 14, 15 + bobY, 28, 5, furL);
        // Tua lông rủ ngang bụng
        px(ctx, 11, 35 + bobY, 6, 5, furD);
        px(ctx, 20, 35 + bobY, 16, 4, belly);
        px(ctx, 39, 35 + bobY, 6, 5, furD);

        // Hai chân trước cột khổng lồ
        px(ctx, 12, 33 + bobY + legL, 9, 15, fur);
        px(ctx, 12, 46 + bobY + legL, 9, 4, hoof);
        px(ctx, 35, 33 + bobY + legR, 9, 15, fur);
        px(ctx, 35, 46 + bobY + legR, 9, 4, hoof);

        // Tai phủ lông gọn hai bên đầu
        px(ctx, 11, 16 + bobY + atkLift, 6, 9, furD);
        px(ctx, 39, 16 + bobY + atkLift, 6, 9, furD);

        // CHỎM ĐẦU VÒM CAO ĐẶC TRƯNG VOI MA MÚT
        const domeTop = isMale ? 7 : 9;
        px(ctx, 17, domeTop + bobY + atkLift, 22, 22 - (domeTop - 7), fur);
        px(ctx, 20, domeTop - 2 + bobY + atkLift, 16, 5, furL); // Chóp lông vòm sáng
        px(ctx, 19, 16 + bobY + atkLift, 18, 14, fur);

        // Mắt uy nghiêm (nheo lại khi gầm/húc)
        if (isBlink || isAtk) {
          px(ctx, 19, 21 + bobY + atkLift, 3, 1, pal.eye);
          px(ctx, 34, 21 + bobY + atkLift, 3, 1, pal.eye);
        } else {
          px(ctx, 19, 20 + bobY + atkLift, 3, 3, pal.eyeWhite);
          px(ctx, 20, 21 + bobY + atkLift, 2, 2, pal.eye);
          px(ctx, 34, 20 + bobY + atkLift, 3, 3, pal.eyeWhite);
          px(ctx, 34, 21 + bobY + atkLift, 2, 2, pal.eye);
        }

        // CẶP NGÀ CONG KHỔNG LỒ (+15% vũ khí — vòng rộng hai bên mặt!)
        const tuskOut = isMale ? 13 : 10;
        // Gốc ngà hai bên vòi
        px(ctx, 17, 25 + bobY + atkLift, 5, 5, tuskD);
        px(ctx, 34, 25 + bobY + atkLift, 5, 5, tuskD);
        // Nhánh ngà vươn rộng & uốn cong lên
        px(ctx, 17 - tuskOut + 4, 27 + bobY + atkLift, tuskOut, 5, tusk);
        px(ctx, 35, 27 + bobY + atkLift, tuskOut, 5, tusk);
        // Đầu ngà cong vút ngược lên trên
        const tipLift = isMale ? 9 : 6;
        px(ctx, 17 - tuskOut + 2, 27 - tipLift + bobY + atkLift, 4, tipLift + 3, tusk);
        px(ctx, 17 - tuskOut + 3, 27 - tipLift + bobY + atkLift, 2, tipLift, tuskL);
        px(ctx, 35 + tuskOut - 2, 27 - tipLift + bobY + atkLift, 4, tipLift + 3, tusk);
        px(ctx, 35 + tuskOut - 1, 27 - tipLift + bobY + atkLift, 2, tipLift, tuskL);

        // Vòi dài phủ lông ở chính giữa
        if (isAtk) {
          // Vòi cuộn vươn cao lên trước trán khi gầm AOE!
          px(ctx, 24, 15 + bobY + atkLift, 8, 12, furD);
          px(ctx, 25, 13 + bobY + atkLift, 6, 6, furL);
          // Vệt sáng đầu 2 ngà quét diện rộng
          px(ctx, 17 - tuskOut + 1, 25 - tipLift + bobY + atkLift, 4, 2, tuskL);
          px(ctx, 35 + tuskOut - 1, 25 - tipLift + bobY + atkLift, 4, 2, tuskL);
        } else {
          const sway = isWalkA ? -1 : isWalkB ? 1 : 0;
          px(ctx, 24, 24 + bobY, 8, 11, fur);
          px(ctx, 25 + sway, 34 + bobY, 6, 8, furD);
          px(ctx, 26 + sway * 2, 40 + bobY, 5, 4, fur);
        }
        return;
      }

      // ========= 3. HƯỚNG LƯNG (UP) =========
      if (dir === 'up') {
        const legL = isWalkA ? -2 : isWalkB ? 2 : 0;
        const legR = isWalkA ? 2 : isWalkB ? -2 : 0;
        const bobY = (isWalkA || isWalkB) ? -1 : 0;
        const tailWag = isWalkA ? -1 : isWalkB ? 1 : (isBlink ? 1 : 0);

        // Hai chân sau trụ lớn
        px(ctx, 12, 33 + bobY + legL, 9, 15, furD);
        px(ctx, 12, 46 + bobY + legL, 9, 4, hoof);
        px(ctx, 35, 33 + bobY + legR, 9, 15, furD);
        px(ctx, 35, 46 + bobY + legR, 9, 4, hoof);

        // Hai đầu ngà cong vươn rộng lộ ra hai bên vai
        const tuskOut = isMale ? 7 : 5;
        px(ctx, 12 - tuskOut, 14 + bobY, tuskOut + 2, 4, tusk);
        px(ctx, 42, 14 + bobY, tuskOut + 2, 4, tusk);

        // Chỏm đầu vòm cao nhô phía trên
        px(ctx, 17, 7 + bobY, 22, 13, fur);
        px(ctx, 20, 5 + bobY, 16, 4, furL);

        // Bướu vai rộng & thân sau dốc phủ lớp lông tầng dày
        px(ctx, 10, 16 + bobY, 36, 22, fur);
        px(ctx, 14, 15 + bobY, 28, 4, furL);
        px(ctx, 12, 22 + bobY, 32, 3, furD);
        px(ctx, 12, 29 + bobY, 32, 3, furD);
        // Diềm lông rủ hai bên hông
        px(ctx, 10, 35 + bobY, 6, 5, furD);
        px(ctx, 40, 35 + bobY, 6, 5, furD);

        // Đuôi chùm lông nhỏ rung nhẹ phía sau
        px(ctx, 25 + tailWag, 35 + bobY, 6, 7, furD);
        px(ctx, 26 + tailWag, 41 + bobY, 4, 4, furDeep);
        return;
      }

      // ========= 4. HƯỚNG NGANG (RIGHT & LEFT MIRRORED) =========
      if (dir === 'left') {
        ctx.translate(56, 0);
        ctx.scale(-1, 1);
      }

      const stride = isWalkA ? 3 : isWalkB ? -3 : 0;
      const bobY = (isWalkA || isWalkB) ? -1 : (isBlink ? 1 : 0);
      // Khi attack: vươn cao vòi gầm + lao hất cặp ngà cong về trước cực lực!
      const atkX = isAtk ? 3 : 0;
      const atkY = isAtk ? -2 : 0;
      const tailLift = isAtk ? -2 : (isBlink ? -1 : 0);

      // Hai chân bên xa (màu tối sâu)
      px(ctx, 13 - stride * 0.6, 34 + bobY, 7, 14, furDeep);
      px(ctx, 13 - stride * 0.6, 46 + bobY, 8, 4, hoof);
      px(ctx, 29 + stride * 0.6, 34 + bobY, 7, 14, furDeep);
      px(ctx, 29 + stride * 0.6, 46 + bobY, 8, 4, hoof);

      // Đuôi chùm lông nhỏ bên trái
      px(ctx, 4, 29 + bobY + tailLift, 5, 4, furD);
      px(ctx, 2, 32 + bobY + tailLift, 4, 5, furDeep);

      // Thân Voi Ma Mút dáng dốc từ vai cao xuống hông sau
      px(ctx, 8, 21 + bobY, 29, 17, fur);
      // Bướu vai cao đồ sộ nối liền đầu
      px(ctx, 20, 13 + bobY, 17, 13, fur);
      px(ctx, 22, 12 + bobY, 13, 4, furL);
      px(ctx, 11, 20 + bobY, 12, 3, furL);

      // Lớp lông tầng xù đậm + diềm lông rủ dày dọc bụng
      px(ctx, 13, 24 + bobY, 3, 10, furD);
      px(ctx, 21, 19 + bobY, 3, 14, furD);
      px(ctx, 29, 20 + bobY, 3, 13, furD);
      px(ctx, 9, 36 + bobY, 6, 4, furD);
      px(ctx, 17, 36 + bobY, 6, 5, furD);
      px(ctx, 25, 36 + bobY, 6, 4, furD);
      px(ctx, 14, 34 + bobY, 14, 4, belly);

      // Hai chân cột bên gần phủ lông dày chắc nịch
      px(ctx, 10 + stride * 0.6, 32 + bobY, 9, 16, fur);
      px(ctx, 11 + stride * 0.6, 33 + bobY, 5, 8, furL);
      px(ctx, 10 + stride * 0.6, 46 + bobY, 10, 4, hoof);

      px(ctx, 26 - stride * 0.6, 31 + bobY, 9, 17, fur);
      px(ctx, 27 - stride * 0.6, 32 + bobY, 5, 8, furL);
      px(ctx, 26 - stride * 0.6, 46 + bobY, 10, 4, hoof);

      // CHỎM ĐẦU VÒM CAO ĐẶC TRƯNG (+15% silhouette)
      const headTop = isMale ? 8 : 10;
      px(ctx, 32 + atkX, headTop + bobY + atkY, 13, 21 - (headTop - 8), fur);
      px(ctx, 34 + atkX, headTop - 2 + bobY + atkY, 9, 4, furL); // Chóp đầu vòm
      // Tai nhỏ phủ lông đặc trưng voi băng hà
      px(ctx, 30 + atkX, 17 + bobY + atkY, 5, 8, furD);

      // Mắt
      if (isBlink || isAtk) {
        px(ctx, 38 + atkX, 19 + bobY + atkY, 3, 1, pal.eye);
      } else {
        px(ctx, 38 + atkX, 18 + bobY + atkY, 3, 3, pal.eyeWhite);
        px(ctx, 39 + atkX, 19 + bobY + atkY, 2, 2, pal.eye);
      }

      // VÒI DÀI LINH HOẠT
      if (isAtk) {
        // Vòi vươn cao uốn cong gầm vang!
        px(ctx, 43 + atkX, 18 + bobY + atkY, 6, 8, fur);
        px(ctx, 46 + atkX, 12 + bobY + atkY, 6, 9, fur);
        px(ctx, 43 + atkX, 9 + bobY + atkY, 7, 5, furL);
      } else {
        const sway = isWalkA ? 2 : isWalkB ? -1 : 0;
        px(ctx, 42, 21 + bobY, 6, 12, fur);
        px(ctx, 43 + sway, 32 + bobY, 5, 9, furD);
        px(ctx, 41 + sway, 39 + bobY, 6, 4, fur); // Đầu vòi hơi uốn vào trong
      }

      // CẶP NGÀ CONG VÚT KHỔNG LỒ (+15% vũ khí — điểm nhấn đắt giá nhất!)
      const tuskSpan = isMale ? 14 : 10;
      const tuskRise = isMale ? 11 : 8;
      // Ngà bên xa (tối hơn tạo chiều sâu 2.5D)
      px(ctx, 41 + atkX, 25 + bobY + atkY, tuskSpan - 1, 3, tuskD);
      px(ctx, 40 + tuskSpan + atkX, 25 - tuskRise + 3 + bobY + atkY, 3, tuskRise - 1, tuskD);
      // Ngà bên gần (sáng sắc, cong chữ J mạnh mẽ)
      px(ctx, 39 + atkX, 26 + bobY + atkY, 5, 4, tuskD); // Gốc ngà
      px(ctx, 41 + atkX, 27 + bobY + atkY, tuskSpan, 4, tusk);
      px(ctx, 41 + tuskSpan - 3 + atkX, 27 - tuskRise + 2 + bobY + atkY, 4, tuskRise + 2, tusk);
      // Highlight sống ngà trắng bóng
      px(ctx, 43 + atkX, 28 + bobY + atkY, tuskSpan - 4, 2, tuskL);
      px(ctx, 41 + tuskSpan - 2 + atkX, 27 - tuskRise + 2 + bobY + atkY, 2, tuskRise - 1, tuskL);

      if (isAtk) {
        // Vệt sáng quét ngà AOE diện rộng!
        px(ctx, 41 + tuskSpan - 2 + atkX, 24 - tuskRise + bobY + atkY, 4, 4, tuskL);
      }
    }
  };

  window.CUSTOM_CREATURE_MODELS[MAMMOTH_MODEL.id] = MAMMOTH_MODEL;
})();