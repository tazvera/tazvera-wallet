/* Reads the first sheet of an .xlsx file in the browser. Nothing is uploaded. */
"use strict";
async function readXlsx(file) {
  const buf = await file.arrayBuffer(), v = new DataView(buf), bytes = new Uint8Array(buf), files = {};
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not xlsx");
  let at = v.getUint32(end + 16, true);
  for (let i = 0; i < v.getUint16(end + 10, true); i++) {
    const n = v.getUint16(at + 28, true), local = v.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + n));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    files[name] = { how: v.getUint16(at + 10, true), data: bytes.subarray(start, start + v.getUint32(at + 20, true)) };
    at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  async function xml(name) {
    const f = files[name];
    if (!f) return null;
    const text = f.how === 0 ? new TextDecoder().decode(f.data)
      : await new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    return new DOMParser().parseFromString(text, "application/xml");
  }
  const tags = function (node, t) { return Array.from(node.getElementsByTagName(t)); };
  const words = function (node) { return tags(node, "t").map(function (t) { return t.textContent; }).join(""); };
  const shared = await xml("xl/sharedStrings.xml");
  const list = shared ? tags(shared, "si").map(words) : [];
  const sheet = await xml(Object.keys(files).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort()[0]);
  if (!sheet) throw new Error("no sheet");
  return tags(sheet, "row").map(function (row) {
    const cells = [];
    tags(row, "c").forEach(function (c) {
      const col = c.getAttribute("r").replace(/\d/g, "").split("").reduce(function (n, ch) { return n * 26 + ch.charCodeAt(0) - 64; }, 0) - 1;
      const val = tags(c, "v")[0], type = c.getAttribute("t");
      cells[col] = type === "s" ? list[Number(val && val.textContent)] : type === "inlineStr" ? words(c) : val ? val.textContent : "";
    });
    return cells;
  });
}
