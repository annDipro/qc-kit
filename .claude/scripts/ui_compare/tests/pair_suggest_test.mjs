// Dùng: node tests/pair_suggest_test.mjs
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pair-'));
const W = (n, o) => (fs.writeFileSync(path.join(dir, n), JSON.stringify(o)), path.join(dir, n));
const st = {};
const fig = W('f.json', { frame: { id: 'root' }, nodes: [
  { id: 'root', name: 'Frame', type: 'frame', parent: null, x: 500, y: 500, w: 400, h: 300 },   // vị trí khung trên trang design không tính
  { id: 'card', name: 'Card', type: 'frame', parent: 'root', x: 20, y: 20, w: 360, h: 100 },
  { id: 'title', name: 'Title', type: 'text', parent: 'card', x: 10, y: 10, w: 100, h: 20, text: 'ログイン' },
  { id: 'icon', name: 'icon', type: 'instance', parent: 'card', x: 300, y: 10, w: 20, h: 20 },
  { id: 'stroke', name: 'Vector', type: 'vector', parent: 'icon', x: 2, y: 2, w: 16, h: 16 },
  { id: 'gone', name: 'Banner', type: 'frame', parent: 'root', x: 20, y: 200, w: 360, h: 60 },
] });
const dom = W('d.json', { nodes: [
  { i: 0, parent: -1, tag: 'body', text: '', x: 0, y: 0, w: 400, h: 300, style: st },
  { i: 1, parent: 0, tag: 'div', text: '', x: 20, y: 21, w: 360, h: 100, style: st },
  { i: 2, parent: 1, tag: 'h1', text: 'ログイン', x: 30, y: 31, w: 120, h: 20, style: st },   // rộng hơn design, chữ giống
  { i: 3, parent: 1, tag: 'svg', text: '', x: 320, y: 31, w: 20, h: 20, style: st },
] });
const out = path.join(dir, 'p.json');
execFileSync('node', [new URL('../pair_suggest.mjs', import.meta.url).pathname, '--figma', fig, '--dom', dom, '--out', out]);
const r = JSON.parse(fs.readFileSync(out, 'utf8'));
const m = Object.fromEntries(r.pairs.map(p => [p.figma, p]));
assert.deepStrictEqual([m.root.dom, m.card.dom, m.title.dom, m.icon.dom], [0, 1, 2, 3]);
assert.strictEqual(m.title.match, 'cao', 'chữ giống hệt bù cho khung lệch');
assert.strictEqual(m.title.checkText, true);
assert.deepStrictEqual(r.todo.map(t => t.figma), ['stroke', 'gone'], 'nét vẽ trong icon và khối không có trên web để lại cho AI');

// web thiếu ô thứ 2: ô thứ 3 xô lên chỗ ô 2, vẫn phải ghép đúng theo nhãn (không lấy ô sai cùng khung)
const fig2 = W('f2.json', { frame: { id: 'r' }, nodes: [
  { id: 'r', name: 'F', type: 'frame', parent: null, x: 0, y: 0, w: 300, h: 300 },
  ...['氏名', '電話', '住所'].flatMap((t, k) => [
    { id: 'f' + k, name: 'Field', type: 'instance', parent: 'r', x: 0, y: k * 80, w: 300, h: 60 },
    { id: 't' + k, name: 'Title', type: 'text', parent: 'f' + k, x: 0, y: 0, w: 40, h: 20, text: t },
  ]),
] });
const dom2 = W('d2.json', { nodes: [
  { i: 0, parent: -1, tag: 'body', text: '', x: 0, y: 0, w: 300, h: 300, style: st },
  { i: 1, parent: 0, tag: 'div', text: '', x: 0, y: 0, w: 300, h: 60, style: st }, { i: 2, parent: 1, tag: 'label', text: '氏名', x: 0, y: 0, w: 40, h: 20, style: st },
  { i: 3, parent: 0, tag: 'div', text: '', x: 0, y: 80, w: 300, h: 60, style: st }, { i: 4, parent: 3, tag: 'label', text: '住所', x: 0, y: 80, w: 40, h: 20, style: st },
] });
const out2 = path.join(dir, 'p2.json');
execFileSync('node', [new URL('../pair_suggest.mjs', import.meta.url).pathname, '--figma', fig2, '--dom', dom2, '--out', out2]);
const m2 = Object.fromEntries(JSON.parse(fs.readFileSync(out2, 'utf8')).pairs.map(p => [p.figma, p.dom]));
assert.deepStrictEqual([m2.f0, m2.f2, m2.t2], [1, 3, 4], 'ô 住所 ghép theo nhãn dù nằm ở chỗ của ô 電話');
assert.strictEqual(m2.f1, undefined, 'ô 電話 không có trên web: để AI ghi thiếu');

// thanh trạng thái điện thoại bị loại; khung bọc trùng khung chỉ ghép một lớp; khối không có thẻ web riêng thành khung ảo
const fig3 = W('f3.json', { frame: { id: 'r' }, nodes: [
  { id: 'r', name: 'F', type: 'frame', parent: null, x: 0, y: 0, w: 300, h: 400 },
  { id: 'sb', name: 'Native / Status Bar', type: 'instance', parent: 'r', x: 0, y: 0, w: 300, h: 44 },
  { id: 'clk', name: '9:41', type: 'text', parent: 'sb', x: 10, y: 10, w: 30, h: 16, text: '9:41' },
  { id: 'blk', name: 'Block', type: 'frame', parent: 'r', x: 0, y: 44, w: 300, h: 120 },
  { id: 'wrap', name: 'Wrap', type: 'frame', parent: 'blk', x: 0, y: 0, w: 300, h: 50 },
  { id: 'inner', name: 'Inner', type: 'frame', parent: 'wrap', x: 0, y: 0, w: 300, h: 50 },
  { id: 'a', name: 'A', type: 'text', parent: 'inner', x: 0, y: 0, w: 100, h: 20, text: '見出し' },
  { id: 'b', name: 'B', type: 'text', parent: 'blk', x: 0, y: 70, w: 100, h: 20, text: '本文です' },
] });
const dom3 = W('d3.json', { nodes: [
  { i: 0, parent: -1, tag: 'body', text: '', x: 0, y: 0, w: 300, h: 400, style: st },
  { i: 1, parent: 0, tag: 'div', text: '', x: 0, y: 0, w: 300, h: 50, style: st },
  { i: 2, parent: 1, tag: 'h2', text: '見出し', x: 0, y: 0, w: 100, h: 20, style: st },
  { i: 3, parent: 0, tag: 'p', text: '本文です', x: 0, y: 70, w: 100, h: 20, style: st },
  { i: 4, parent: 0, tag: 'span', text: '他', x: 0, y: 300, w: 20, h: 20, style: st },
] });
const out3 = path.join(dir, 'p3.json');
execFileSync('node', [new URL('../pair_suggest.mjs', import.meta.url).pathname, '--figma', fig3, '--dom', dom3, '--out', out3]);
const r3 = JSON.parse(fs.readFileSync(out3, 'utf8')), m3 = Object.fromEntries(r3.pairs.map(p => [p.figma, p]));
assert.deepStrictEqual(r3.exclude[0].figma, ['sb'], 'thanh trạng thái vào exclude');
assert.ok(!m3.sb && !m3.clk, 'không ghép phần tử trong thanh trạng thái');
assert.strictEqual(m3.wrap.dom, 1); assert.strictEqual(m3.inner, undefined, 'lớp bọc trùng khung chỉ ghép lớp ngoài');
assert.strictEqual(m3.a.dom, 2); assert.strictEqual(m3.b.dom, 3);
assert.deepStrictEqual([m3.blk.dom, m3.blk.domBox.of], [null, 0], 'khối không có thẻ web riêng: khung ảo theo phần tử chung');
// --root-dom: biến thể component nằm ở (0,0), phần tử web ở giữa trang; chữ mẫu không đối chiếu; chữ trong ô nhập ghép vào ô
{
  const vf = W('v.json', { frame: { id: 'v' }, nodes: [
    { id: 'v', name: 'Case=Error', type: 'component', parent: null, x: 0, y: 0, w: 300, h: 100 },
    { id: 'lab', name: 'Title Field', type: 'text', parent: 'v', x: 0, y: 0, w: 80, h: 20, text: 'Title Field' },
    { id: 'box', name: 'Input Area', type: 'frame', parent: 'v', x: 0, y: 30, w: 300, h: 40 },
    { id: 'ph', name: 'Input area', type: 'text', parent: 'box', x: 12, y: 40, w: 200, h: 20, text: 'Input area' },
    { id: 'err', name: 'msg', type: 'text', parent: 'v', x: 0, y: 80, w: 300, h: 20, text: 'Sample error' },
  ] });
  const vd = W('vd.json', { nodes: [
    { i: 0, parent: -1, tag: 'body', text: '', x: 0, y: 0, w: 390, h: 800, style: st },
    { i: 1, parent: 0, tag: 'h1', text: 'Sample error', x: 0, y: 0, w: 300, h: 20, style: st },   // bẫy: cùng chữ, ngoài component
    { i: 2, parent: 0, tag: 'div', text: '', x: 16, y: 400, w: 358, h: 100, style: st },
    { i: 3, parent: 2, tag: 'label', text: 'メールアドレス', x: 16, y: 400, w: 100, h: 20, style: st },
    { i: 4, parent: 2, tag: 'input', text: '', x: 16, y: 430, w: 358, h: 40, style: st },
    { i: 5, parent: 2, tag: 'p', text: 'メール形式が正しくありません', x: 16, y: 480, w: 358, h: 20, style: st },
  ] });
  const o = path.join(dir, 'pv.json');
  execFileSync('node', [new URL('../pair_suggest.mjs', import.meta.url).pathname, '--figma', vf, '--dom', vd, '--root-dom', '2', '--out', o]);
  const v = Object.fromEntries(JSON.parse(fs.readFileSync(o, 'utf8')).pairs.map(p => [p.figma, p]));
  assert.deepStrictEqual([v.v.dom, v.lab.dom, v.box.dom, v.ph.dom, v.err.dom], [2, 3, 4, 4, 5], 'ghim gốc rồi ghép trong phần tử đó');
  assert.deepStrictEqual(v.v.skip, ['vị trí', 'rộng']);
  assert.ok(!v.lab.checkText && v.lab.skip.includes('rộng'), 'chữ mẫu của biến thể: không đối chiếu nội dung, không so rộng');
}
console.log('pair_suggest: ALL OK');
