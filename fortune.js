(() => {
  "use strict";
  // 出現比率を扱う純粋関数。賞金・景品のない、お遊び用のおみくじ。
  function draw(rows, random = Math.random()) {
    if (!Array.isArray(rows) || !rows.length || !Number.isFinite(random) || random < 0 || random >= 1 ||
        rows.some((row) => !Number.isFinite(row.weight) || row.weight <= 0)) throw new Error("Invalid fortune data");
    const total = rows.reduce((sum, row) => sum + row.weight, 0);
    if (!Number.isFinite(total)) throw new Error("Invalid fortune total");
    let point = random * total;
    for (const row of rows) { point -= row.weight; if (point < 0) return { ...row }; }
    return { ...rows[rows.length - 1] };
  }
  window.NengaFortune = Object.freeze({ draw });
})();
