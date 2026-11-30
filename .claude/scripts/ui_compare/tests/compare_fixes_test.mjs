// Dùng: node tests/compare_fixes_test.mjs
// Kiểm các lỗi báo nhầm đã sửa (thấy trên màn login, 2026-11-30): vị trí khung gốc, chữ có link bên trong,
// màu chuyển sắc, viền trong suốt, màu chữ gợi ý của ô nhập trống, chữ trộn nhiều màu.
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cmp-'));
const W = (n, o) => (fs.writeFileSync(path.join(dir, n), JSON.stringify(o)), path.join(dir, n));
const S = (o = {}) => ({ color: 'rgb(0, 0, 0)', bg: 'rgba(0, 0, 0, 0)', fontSize: 14, lineHeight: 20, fontWeight: 400, fontFamily: 'Noto Sans JP',
  padding: [0, 0, 0, 0], radius: 0, borderWidth: 0, borderColor: 'rgb(0, 0, 0)', opacity: 1, ...o });
const fig = W('f.json', { frame: { id: 'root', name: 'Frame', width: 400, height: 300 }, nodes: [
  { id: 'root', name: 'Frame', type: 'frame', parent: 'canvas', x: 1974, y: 736, w: 400, h: 300, styleFetched: true, style: { bg: '#ffffff' } },
  { id: 'row', name: 'row', type: 'text', parent: 'root', x: 0, y: 0, w: 400, h: 20, text: '方はこちら', styleFetched: true,
    style: { color: '#111827', fontSize: 14, fontWeight: 400, segments: [{ text: '方は', fill: '#111827' }, { text: 'こちら', fill: 'GRADIENT_LINEAR' }] } },
  { id: 'btn', name: 'Button', type: 'frame', parent: 'root', x: 0, y: 40, w: 400, h: 44, styleFetched: true, style: { bgGradient: true, radius: 8 } },
  { id: 'inp', name: 'Input', type: 'frame', parent: 'root', x: 0, y: 100, w: 400, h: 44, styleFetched: true,
    style: { bg: '#ffffff', borderWidth: 1, borderColor: '#eaecf0', radius: 10 } },
  { id: 'ph', name: 'placeholder', type: 'text', parent: 'inp', x: 16, y: 11, w: 300, h: 21, text: 'example', styleFetched: true, style: { color: '#98a2b3', fontSize: 14, fontWeight: 400 } },
] });
const dom = W('d.json', { page: { width: 400, height: 300, docHeight: 300 }, nodes: [
  { i: 0, parent: -1, tag: 'main', text: '', x: 0, y: 0, w: 400, h: 300, style: S({ bg: 'rgb(255, 255, 255)' }) },
  { i: 1, parent: 0, tag: 'p', text: '方は', x: 0, y: 0, w: 400, h: 20, style: S({ color: 'rgb(102, 112, 133)' }) },
  { i: 2, parent: 1, tag: 'a', text: 'こちら', x: 300, y: 0, w: 42, h: 20, style: S({ fontWeight: 700 }) },
  { i: 3, parent: 0, tag: 'button', text: '', x: 0, y: 40, w: 400, h: 44, style: S({ bg: 'rgb(246, 61, 104)', bgGradient: true, radius: 8, borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0)' }) },
  { i: 4, parent: 0, tag: 'input', text: '', attrs: { empty: 'true', placeholder: 'example', placeholderColor: 'rgb(152, 162, 179)' }, x: 0, y: 100, w: 400, h: 44,
    style: S({ color: 'rgb(24, 34, 48)', bg: 'rgb(255, 255, 255)', borderWidth: 1, borderColor: 'rgb(234, 236, 240)', radius: 10 }) },
] });
const pairs = W('p.json', { pairs: [
  { figma: 'root', dom: 0, match: 'cao' }, { figma: 'row', dom: 1, match: 'cao', checkText: true },
  { figma: 'btn', dom: 3, match: 'cao' }, { figma: 'inp', dom: 4, match: 'cao', checkText: true },
] });
const out = path.join(dir, 'r.json');
execFileSync('node', [new URL('../compare.mjs', import.meta.url).pathname, '--figma', fig, '--dom', dom, '--pairs', pairs, '--out', out]);
const r = JSON.parse(fs.readFileSync(out, 'utf8'));
const ck = id => r.pairs.find(p => p.figma === id).checks;
assert.strictEqual(ck('root').position.status, 'passed', 'vị trí khung trên trang design không được tính');
assert.strictEqual(ck('row').text_content.status, 'passed', 'chữ trong link con được gộp vào câu');
assert.strictEqual(ck('row').text_color.status, 'mismatch', 'chữ trộn màu: so màu đoạn đầu (#111827) với phần tử bọc câu');
assert.strictEqual(ck('btn').background.status, 'not_comparable', 'màu chuyển sắc không so bằng số');
assert.strictEqual(ck('btn').border.status, 'passed', 'viền trong suốt trên web = không có viền');
assert.strictEqual(ck('inp').text_color.status, 'passed', 'ô trống: so màu chữ gợi ý, không so màu chữ đã nhập');
assert.strictEqual(ck('inp').text_content.status, 'passed', 'ô trống: so chữ gợi ý');
assert.deepStrictEqual(r.findings.map(f => `${f.figma}:${f.prop}`), ['row:màu chữ']);
console.log('compare_fixes: ALL OK');

// figma_meta: node chữ không được có màu nền (lỗi đã gặp: màu chữ bị chép sang `bg`)
{
  const src = W('src.json', { id: 'R', name: 'R', type: 'FRAME', x: 0, y: 0, width: 100, height: 50, fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }], children: [
    { id: 'T', name: 'T', type: 'TEXT', x: 0, y: 0, width: 50, height: 20, text: 'あ', fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }], fontSize: 14 }] });
  const o = path.join(dir, 'fm.json');
  execFileSync('node', [new URL('../figma_meta.mjs', import.meta.url).pathname, '--in', src, '--out', o, '--source', 'original', '--file-key', 'k', '--file-name', 'f']);
  const t = JSON.parse(fs.readFileSync(o, 'utf8')).nodes.find(n => n.id === 'T');
  assert.strictEqual(t.style.color, '#000000'); assert.strictEqual(t.style.bg, undefined, 'node chữ không có nền');
  console.log('figma_meta text style: OK');
}
