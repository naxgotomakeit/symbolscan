// Synthetic lighting plans. First sheet contains 8 lamps, second contains 6.
export async function example() {
  const doc = await PDFLib.PDFDocument.create(),
    ink = PDFLib.rgb(0.12, 0.19, 0.26),
    gray = PDFLib.rgb(0.57, 0.63, 0.7);
  for (let i = 0; i < 2; i++) {
    const p = doc.addPage([900, 600]);
    const line = (x, y, u, v, thickness = 1, color = ink) =>
      p.drawLine({ start: { x, y }, end: { x: u, y: v }, color, thickness });
    const rect = (x, y, width, height, borderWidth = 1, borderColor = ink) =>
      p.drawRectangle({ x, y, width, height, borderWidth, borderColor });
    const text = (s, x, y, size = 10, color = ink) =>
      p.drawText(s, { x, y, size, color });
    rect(24, 24, 852, 552);
    text("NORTH   /   STUDIO", 48, 542, 16);
    text("LIGHTING PLAN     /     LEVEL 0" + (i + 1), 615, 542, 12);
    line(24, 521, 876, 521);
    rect(76, 110, 748, 364, 6);
    line(76, 292, 824, 292, 4);
    for (const x of [330, 572]) {
      for (const y of [110, 292]) {
        line(x, y, x, y + 34, 4);
        line(x, y + 80, x, y + 182, 4);
        line(x, y + 34, x + 44, y + 34);
        let a = x + 44,
          b = y + 34;
        for (let j = 1; j <= 16; j++) {
          let X = x + 44 * Math.cos((j * Math.PI) / 32),
            Y = y + 34 + 44 * Math.sin((j * Math.PI) / 32);
          line(a, b, X, Y, 0.7, gray);
          a = X;
          b = Y;
        }
      }
    }
    for (const x of [150, 400, 652])
      for (const y of [110, 474]) {
        line(x, y, x + 100, y, 7, PDFLib.rgb(1, 1, 1));
        rect(x, y - 3, 100, 6);
        line(x, y, x + 100, y);
      }
    const rooms = ["STUDIO", "MEETING", "OFFICE", "WORKSHOP", "LOBBY", "STORE"];
    for (let j = 0; j < 6; j++) {
      const x = [200, 450, 700][j % 3],
        y = j < 3 ? 380 : 200;
      text(rooms[j], x - 25, y + 51, 10, gray);
      rect(x - 38, y - 67, 76, 24, 0.8, gray);
      for (const dx of [-26, 0, 26])
        rect(x + dx - 8, y - 80, 16, 11, 0.8, gray);
      rect(x + 77, y + 42, 14, 14, 1.8);
      line(x + 84, y + 42, x + 84, y + 56, 1.6);
      for (const u of !i && j % 3 === 0 ? [x - 52, x + 52] : [x]) {
        p.drawCircle({ x: u, y, size: 13, borderWidth: 2, borderColor: ink });
        line(u - 9, y - 9, u + 9, y + 9, 2);
        line(u - 9, y + 9, u + 9, y - 9, 2);
      }
    }
    for (const x of [76, 330, 572, 824]) line(x, 485, x, 508, 0.7, gray);
    line(76, 498, 824, 498, 0.7, gray);
    for (const x of [190, 438, 685]) text("4 200", x, 502, 8, gray);
    line(24, 78, 876, 78);
    text("SS   /   01     +     SAMPLE DRAWING", 48, 46, 11);
    text("FOR DEMONSTRATION ONLY", 370, 46, 10, gray);
    text("E - 0" + (i + 1), 777, 44, 17);
  }
  return doc.save();
}
