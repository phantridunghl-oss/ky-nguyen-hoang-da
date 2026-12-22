/**
 * Hook an toàn cho js/render.js — Tích hợp window.CUSTOM_CREATURE_MODELS 0% lỗi fallback
 * Đặt file tại: data/models/render_hook_patch.js (load SAU js/render.js)
 *
 * Cách dùng:
 * 1) Trong index.html, thêm theo thứ tự:
 *    <script src="data/models/creature_model_engine.js"></script>
 *    <script src="data/models/model_dodo.js"></script>
 *    <!-- Thêm các model_<id>.js tiếp theo ở đây -->
 *    <script src="js/render.js"></script>
 *    <script src="data/models/render_hook_patch.js"></script>
 *
 * 2) Trong js/render.js, tại 3 vị trí vẽ sinh vật (wild entities, companion pets, mounted pet),
 *    chỉ cần gọi `R.tryDrawCustomCreature(ctx, entity, opts)` — nếu trả về `true` thì bỏ qua
 *    khối vẽ cũ (`R.bakeCreature4Dir`), nếu trả về `false` (loài chưa nâng cấp) thì chạy hình cũ
 *    nguyên bản 100% không lỗi!
 */
(function () {
  'use strict';

  window.KNG = window.KNG || {};
  const R = window.KNG.Render;
  if (!R) return;

  /**
   * Wrapper an toàn để gọi từ js/render.js
   * @returns {boolean} true nếu loài đã có model mới và đã vẽ xong; false -> fallback hình cũ
   */
  R.tryDrawCustomCreature = function (ctx, entity, opts) {
    const engine = window.KNG.ModelEngine;
    if (!engine || !entity) return false;
    const spec = (opts && opts.spec) || entity.spec || (entity.creatureId && window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[entity.creatureId]);
    if (!spec || !engine.hasModel(spec.id)) return false;

    try {
      return engine.render(ctx, entity, Object.assign({}, opts, { spec }));
    } catch (err) {
      // Bảo vệ 0% crash trên Mobile: nếu có lỗi bất ngờ sẽ tự fallback về hình cũ
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('[CustomModel] Fallback to legacy sprite for:', spec.id, err);
      }
      return false;
    }
  };

  /**
   * API tiện ích cho hệ thống Touch / Ống nhòm (Spyglass) / Cưỡi thú (Mount)
   */
  R.getCreatureTouchRadius = function (entity, spec) {
    const engine = window.KNG.ModelEngine;
    if (engine) return engine.getTouchRadius(entity, spec);
    return Math.round(28 * ((entity && entity.scale) || 1));
  };

  R.getCreatureAnchor = function (entity, spec, anchorName, dir) {
    const engine = window.KNG.ModelEngine;
    if (engine) return engine.getAnchor(entity, spec, anchorName, dir);
    return { x: entity ? entity.x : 0, y: (entity ? entity.y : 0) - 16 };
  };
})();

/* ============================================================================
 * ĐOẠN HOOK 6 DÒNG CẦN CHÈN VÀO js/render.js (TẠI 3 ĐIỂM VẼ SINH VẬT):
 * ============================================================================
 *
 * [1] Trong vòng lặp (state.entities || []).forEach(e => { ... }) (khoảng dòng 490):
 *     // Đổi điều kiện đầu dòng để vẫn vẽ xác chết (e.corpse) nếu game có cơ chế lột da:
 *     // if ((e.dead && !e.corpse) || e === state.grabbedEntity || ...) return;
 *
 *     const renderedNew = R.tryDrawCustomCreature(ctx, e, {
 *       spec: e.spec, time: t, quality: q,
 *       dir: e.dir || (e.faceX < 0 ? 'left' : 'right'),
 *       inWater: !state.diving && e.habitat === 'land' && terrain.isWater(e.x, e.y),
 *       isCorpse: !!(e.corpse || e.isCorpse)
 *     });
 *     if (!renderedNew) {
 *       // ... Giữ nguyên toàn bộ code vẽ cũ bằng R.bakeCreature4Dir(...) ...
 *     }
 *
 * [2] Trong vòng lặp (state.pets || []).forEach(pet => { ... }) (khoảng dòng 557):
 *     const renderedPet = R.tryDrawCustomCreature(ctx, pet, {
 *       spec: sp, time: t, quality: q,
 *       dir: pet.resting ? 'down' : (pet.dir || 'right'),
 *       inWater: !state.diving && sp.habitat === 'land' && terrain.isWater(pet.x, pet.y),
 *       isKO: !!pet.resting
 *     });
 *     if (!renderedPet) {
 *       // ... Giữ nguyên code vẽ pet cũ bằng R.bakeCreature4Dir(...) ...
 *     }
 *
 * [3] Trong khối vẽ thú đang cưỡi (state.mounted && state.activePet) (khoảng dòng 623):
 *     const renderedMount = R.tryDrawCustomCreature(ctx, state.activePet, {
 *       spec: msp, x: p.x, y: p.y + 4, time: t, quality: q, dir: pDir,
 *       moving, crouching: !!state.sitting, landed: !state.flying,
 *       inWater: !!state.swimming, skipShadow: true
 *     });
 *     if (!renderedMount) {
 *       // ... Giữ nguyên code vẽ mount cũ bằng R.bakeCreature4Dir(...) ...
 *     }
 * ============================================================================ */