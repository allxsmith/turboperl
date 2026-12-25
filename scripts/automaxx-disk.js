// Makes static/programs/dos/automaxx-disk.zip: a 21 MB hard disk from 1990 with AUTOMAXX 3.41 set up on it.
// Run it again after changing AMAXX341.ZIP or the folders below: node scripts/automaxx-disk.js
// AUTOMAXX reads the disk's sectors itself, so it needs a whole disk and not just a folder with its files.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const here = path.join(__dirname, '..', 'static', 'programs', 'dos');
const SECTOR = 512, SECTORS = 17, HEADS = 4, CYLINDERS = 615; // the usual 20 megabyte drive of the day
const START = SECTORS, TOTAL = SECTORS * HEADS * (CYLINDERS - 1) - START;
const PER = 4, FAT = 42, ROOT = 512, ROOT_SECTORS = ROOT * 32 / SECTOR;
const DATA = START + 1 + 2 * FAT + ROOT_SECTORS;

// Takes the files out of an ordinary zip.
function unzip(zip) {
  const files = [];
  let at = zip.readUInt32LE(zip.lastIndexOf(Buffer.from('PK\x05\x06')) + 16);
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const [method, time, date] = [10, 12, 14].map((o) => zip.readUInt16LE(at + o));
    const [size, nameLength, extra, comment, start] = [zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32), zip.readUInt32LE(at + 42)];
    const from = start + 30 + zip.readUInt16LE(start + 26) + zip.readUInt16LE(start + 28);
    const packed = zip.subarray(from, from + size);
    files.push({name: zip.toString('latin1', at + 46, at + 46 + nameLength), data: method ? zlib.inflateRawSync(packed) : packed, time, date});
    at += 46 + nameLength + extra + comment;
  }
  return files;
}

const disk = Buffer.alloc(SECTOR * SECTORS * HEADS * CYLINDERS);
const fat = new Uint16Array(FAT * SECTOR / 2);
fat[0] = 0xfff8; fat[1] = 0xffff;
let free = 2;
const place = (cluster) => (DATA + (cluster - 2) * PER) * SECTOR;

function put(data, least = 0) {
  const count = Math.max(least, Math.ceil(data.length / (PER * SECTOR)));
  if (!count) return 0;
  const first = free;
  for (let i = 0; i < count; i++) fat[free + i] = i === count - 1 ? 0xffff : free + i + 1;
  free += count;
  data.copy(disk, place(first));
  return first;
}
const when = {time: 9 << 11 | 12 << 5, date: (1990 - 1980) << 9 | 11 << 5 | 10}; // 10 November 1990, 9:12 in the morning
function entry(name, kind, cluster, size, {time, date} = when) {
  const e = Buffer.alloc(32);
  const [a, b = ''] = /^\.+$/.test(name) ? [name] : name.split('.');
  e.write(kind === 8 ? name.padEnd(11) : a.padEnd(8) + b.padEnd(3), 0, 11, 'latin1');
  e[11] = kind;
  e.writeUInt16LE(time, 14); e.writeUInt16LE(date, 16); // made on; DOSBox shows this one
  e.writeUInt16LE(time, 22); e.writeUInt16LE(date, 24); e.writeUInt16LE(cluster, 26); e.writeUInt32LE(size, 28);
  return e;
}
const FILE = 0x20, FOLDER = 0x10, LABEL = 8;
function folder(name, files) {
  const own = put(Buffer.alloc((files.length + 2) * 32), 1);
  const list = [entry('.', FOLDER, own, 0), entry('..', FOLDER, 0, 0), ...files.map((f) => entry(f.name, FILE, put(f.data), f.data.length, f))];
  Buffer.concat(list).copy(disk, place(own));
  return entry(name, FOLDER, own, 0);
}
const text = (...lines) => Buffer.from(lines.join('\r\n') + '\r\n', 'latin1');

const zip = unzip(fs.readFileSync(path.join(here, 'AMAXX341.ZIP')));
const sample = zip.find((f) => f.name === 'SAMPLE.DAT');
const maxx = [...zip, {...sample, ...when, name: 'AUTOMAXX.DAT'}, // the manual says to start with a copy of the sample menus
  {...when, name: 'MENU.BAT', data: text('echo off', 'automaxx e=c:\\maxx %1', 'autotemp')}].sort((a, b) => (a.name < b.name ? -1 : 1));
const root = [entry('AUTOMAXX', LABEL, 0, 0), folder('MAXX', maxx),
  ...['BBS', 'DBASE', 'LOTUS', 'MIRROR', 'TELIX', 'TEXT', 'WP'].map((name) => folder(name, [])), // where the sample menus go looking
  (() => { const data = text('@ECHO OFF', 'PROMPT $P$G', 'PATH=C:\\MAXX;Z:\\', 'CD \\MAXX', 'MENU'); return entry('AUTOEXEC.BAT', FILE, put(data), data.length); })()];
Buffer.concat(root).copy(disk, (START + 1 + 2 * FAT) * SECTOR);

// The first sector says where the disk's one partition is, and the partition's first sector says how it is laid out.
Buffer.from([0x80, 1, 1, 0, 4, HEADS - 1, SECTORS | ((CYLINDERS - 2) >> 2 & 0xc0), (CYLINDERS - 2) & 255]).copy(disk, 446);
disk.writeUInt32LE(START, 454); disk.writeUInt32LE(TOTAL, 458); disk.writeUInt16LE(0xaa55, 510);
const boot = disk.subarray(START * SECTOR);
Buffer.from([0xeb, 0x3c, 0x90]).copy(boot); boot.write('MSDOS4.0', 3, 'latin1');
[[11, SECTOR], [14, 1], [17, ROOT], [19, TOTAL], [22, FAT], [24, SECTORS], [26, HEADS], [28, START]].forEach(([o, v]) => boot.writeUInt16LE(v, o));
boot[13] = PER; boot[16] = 2; boot[21] = 0xf8; boot[36] = 0x80; boot[38] = 0x29;
boot.writeUInt32LE(0x19901110, 39); boot.write('AUTOMAXX   FAT16   ', 43, 'latin1'); boot.writeUInt16LE(0xaa55, 510);
for (let i = 0; i < 2; i++) Buffer.from(fat.buffer).copy(disk, (START + 1 + i * FAT) * SECTOR);

// Pack it up as a zip with one file in it.
const name = Buffer.from('AUTOMAXX.IMG'), packed = zlib.deflateRawSync(disk, {level: 9}), crc = zlib.crc32(disk);
const head = (sign, size) => { const h = Buffer.alloc(size); h.writeUInt32LE(sign, 0); return h; };
const facts = (h, o) => { h.writeUInt16LE(20, o); h.writeUInt16LE(8, o + 4); h.writeUInt16LE(when.time, o + 6); h.writeUInt16LE(when.date, o + 8); h.writeUInt32LE(crc, o + 10); h.writeUInt32LE(packed.length, o + 14); h.writeUInt32LE(disk.length, o + 18); h.writeUInt16LE(name.length, o + 22); return h; };
const local = facts(head(0x04034b50, 30), 4), central = facts(head(0x02014b50, 46), 6), end = head(0x06054b50, 22);
end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + packed.length, 16);
fs.writeFileSync(path.join(here, 'automaxx-disk.zip'), Buffer.concat([local, name, packed, central, name, end]));
console.log(`Made automaxx-disk.zip: ${maxx.length} files in C:\\MAXX.`);
if (process.argv[2]) fs.writeFileSync(process.argv[2], disk);
