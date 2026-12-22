// Card illustrations, drawn as SVG in the palette of Vietnamese lacquer painting.
const INK = '#1c0a0b', SHELL = '#f3e7d1', RED = '#cf3a22', DEEP = '#8f1f16', GOLD = '#dda63a', TEAL = '#1f625c', DTEAL = '#123f3c', SKIN = '#edc79b', SHADE = '#d3a273', GREY = '#a99b8c';
const FIELD = { village: [TEAL, DTEAL], wolf: [RED, DEEP], third: [GOLD, '#a8701d'] };

const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const line = (d, c = INK, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const g = (t, s) => `<g transform="${t}">${s}</g>`;

function wolf({ fur = INK, shade = '#3a1a1a', ear = RED, eye = GOLD, muzzle = '#4a2524', nose = INK, tooth = SHELL } = {}) {
  return p('M100 226C74 222 60 196 50 178L26 172L38 150L28 142L38 122L28 48L72 84C88 76 112 76 128 84L172 48L162 122L172 142L162 150L174 172L150 178C140 196 126 222 100 226Z', fur)
    + p('M100 80C112 77 122 80 128 84L172 48L162 122L172 142L162 150L174 172L150 178C140 196 126 222 100 226Z', shade)
    + p('M38 66L64 90L46 114Z', ear) + p('M162 66L136 90L154 114Z', ear)
    + p('M82 134C90 126 110 126 118 134L124 176C118 200 108 208 100 208C92 208 82 200 76 176Z', muzzle)
    + p('M52 122L90 138C84 150 64 148 52 122Z', eye) + p('M148 122L110 138C116 150 136 148 148 122Z', eye)
    + p('M72 131L78 134L74 143L69 140Z', INK) + p('M128 131L122 134L126 143L131 140Z', INK)
    + p('M84 160Q100 150 116 160L106 174Q100 178 94 174Z', nose)
    + line('M100 176V184M78 180Q88 194 100 184Q112 194 122 180', nose, 3.5)
    + p('M84 187L90 201L95 188Z', tooth) + p('M116 187L110 201L105 188Z', tooth)
    + line('M100 90V112M88 94L92 110M112 94L108 110', ear, 3);
}
function person({ robe = RED, robe2 = DEEP, skin = SKIN, hair = INK, mouth = 'M91 160Q100 166 109 160', eyes = 'open', brow = true, collar = SHELL, back = '' } = {}) {
  const e = { open: dot(87, 137, 3.6, INK) + dot(113, 137, 3.6, INK), shut: line('M80 137Q87 142 93 137M107 137Q113 142 120 137', INK, 3.5), sad: line('M80 139Q87 135 93 140M107 140Q113 135 120 139', INK, 3.5) }[eyes];
  return back + p('M22 244C24 204 56 186 100 184C144 186 176 204 178 244Z', robe) + p('M100 184C144 186 176 204 178 244H100Z', robe2)
    + p('M86 166H114V190L100 206L86 190Z', SHADE) + line('M80 187L100 212L120 187', collar, 7)
    + p('M66 128C66 98 134 98 134 128C134 160 118 178 100 178C82 178 66 160 66 128Z', skin)
    + p('M108 105C126 108 134 116 134 128C134 160 118 178 100 178C116 166 124 140 108 105Z', SHADE, 'opacity=".55"')
    + (hair ? p('M62 134C54 84 146 84 138 134C132 116 122 112 100 112C78 112 68 116 62 134Z', hair) : '')
    + e + (brow ? line('M79 127L93 126M107 126L121 127', INK, 3) : '') + line('M100 138L97 151H102', SHADE, 3) + line(mouth, DEEP, 3.5);
}
const conical = (c = GOLD, d = '#b57b22') => p('M20 122Q58 88 100 52Q142 88 180 122Q100 146 20 122Z', c) + p('M100 52Q142 88 180 122Q142 133 100 134Z', d) + line('M100 54L62 128M100 54L100 134M100 54L138 128', '#8b5a16', 2) + line('M66 131Q68 160 100 181Q132 160 134 131', RED, 3);
const turban = (c, d) => p('M60 122C54 84 146 84 140 122C120 106 80 106 60 122Z', c) + p('M62 112Q100 86 138 112M66 102Q100 80 134 102', 'none', `stroke="${d}" stroke-width="4"`);
const gourd = (x, y, c, s = 1) => g(`translate(${x} ${y}) scale(${s})`, p('M-6 -30H6V-22C16 -18 15 -4 8 0C26 6 26 36 0 36C-26 36 -26 6 -8 0C-15 -4 -16 -18 -6 -22Z', c, `stroke="${INK}" stroke-width="3"`) + p('M-6 -36H6V-28H-6Z', RED) + line('M-12 16Q-14 26 -4 29', SHELL, 3));
const heart = (x, y, s, c = RED) => g(`translate(${x} ${y}) scale(${s})`, p('M0 20C-34 -4 -20 -26 0 -10C20 -26 34 -4 0 20Z', c));
const star = (x, y, r, c) => p(Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * .42 : r; return `${i ? 'L' : 'M'}${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`; }).join('') + 'Z', c);
const fist = (x, y) => p(`M${x - 13} ${y - 8}Q${x} ${y - 17} ${x + 13} ${y - 8}V${y + 9}Q${x} ${y + 17} ${x - 13} ${y + 9}Z`, SKIN, `stroke="${INK}" stroke-width="2.5"`) + line(`M${x - 4} ${y - 9}V${y + 2}M${x + 5} ${y - 9}V${y + 2}`, SHADE, 2);

const FIG = {
  danlang: () => person({ robe: '#6b3a22', robe2: '#4d2817' }) + conical(),
  tientri: () => person({ robe: '#6d2140', robe2: '#4b152c', eyes: 'shut', hair: INK }) + turban(SHELL, GREY)
    + p('M72 92Q100 66 128 92Q100 116 72 92Z', GOLD, `stroke="${INK}" stroke-width="3"`) + dot(100, 92, 10, INK) + dot(103, 89, 3, SHELL)
    + dot(100, 222, 25, '#9fd0c6') + p('M100 197A25 25 0 0 1 100 247Q118 222 100 197Z', '#5b9f95') + dot(91, 213, 5, SHELL),
  baove: () => person({ robe: '#7a4a1c', robe2: '#573210', brow: true, mouth: 'M91 161H109' }) + p('M58 122Q58 78 100 74Q142 78 142 122L128 114H72Z', GREY) + p('M100 74Q142 78 142 122L128 114H100Z', '#77695d') + p('M94 76Q100 44 112 50Q104 60 106 76Z', RED)
    + dot(100, 214, 44, GOLD) + dot(100, 214, 37, '#8d5716') + dot(100, 214, 33, GOLD) + star(100, 214, 24, INK) + dot(100, 214, 5, GOLD),
  phuthuy: () => person({ robe: '#38234f', robe2: '#241536', mouth: 'M90 159Q102 168 112 157', hair: '#7d2415' }) + p('M44 118Q70 104 82 58Q92 34 122 40Q108 50 116 74Q124 102 156 118Q100 134 44 118Z', '#241536') + p('M71 97Q100 108 125 97L130 107Q100 119 66 107Z', RED) + gourd(48, 204, '#4fa08f') + gourd(152, 204, '#b22c1c'),
  thosan: () => line('M150 74Q196 130 150 238', '#6b3a18', 8) + line('M150 74L150 238', SHELL, 2) + person({ robe: '#3f5d33', robe2: '#2a4223', mouth: 'M91 161H109' }) + p('M50 114Q62 72 100 74Q138 72 150 114Q100 100 50 114Z', '#6b3a18') + p('M128 80Q150 40 164 48Q156 72 136 94Z', RED) + line('M96 216L186 150', '#d8b06a', 5) + p('M192 145L174 150L183 163Z', SHELL) + fist(150, 178),
  cupid: () => p('M60 200C10 190 2 130 14 112C26 132 50 140 70 170Z', SHELL) + p('M140 200C190 190 198 130 186 112C174 132 150 140 130 170Z', '#d9c6a6') + person({ robe: '#d98a7a', robe2: '#b8604f', hair: '#8b4a1c', mouth: 'M88 157Q100 169 112 157' }) + dot(70, 106, 13, '#8b4a1c') + dot(88, 96, 14, '#8b4a1c') + dot(110, 95, 14, '#74390f') + dot(130, 106, 13, '#74390f') + heart(100, 218, 1.25) + line('M58 238L142 196', GOLD, 5) + p('M150 192L134 193L141 205Z', GOLD),
  cobe: () => person({ robe: RED, robe2: DEEP, mouth: 'M95 163Q100 160 105 163' }) + p('M62 130C44 130 34 150 42 172C50 162 58 158 64 150Z', INK) + p('M138 130C156 130 166 150 158 172C150 162 142 158 136 150Z', INK) + dot(60, 132, 7, GOLD) + dot(140, 132, 7, GOLD)
    + p('M58 150Q64 118 78 120V160Z', SKIN, `stroke="${INK}" stroke-width="2.5"`) + p('M142 150Q136 118 122 120V160Z', SKIN, `stroke="${INK}" stroke-width="2.5"`) + line('M70 124V154M130 124V154', SHADE, 2.5) + dot(88, 137, 5.5, INK) + dot(112, 137, 5.5, INK) + dot(90, 135, 1.8, SHELL) + dot(114, 135, 1.8, SHELL),
  gialang: () => person({ robe: '#2d2a5a', robe2: '#1d1a40', hair: null, eyes: 'shut', brow: false, mouth: '' }) + turban('#1d1a40', '#4a468a') + p('M70 152Q86 146 100 156Q114 146 130 152Q134 200 100 234Q66 200 70 152Z', SHELL) + p('M100 156Q114 146 130 152Q134 200 100 234Z', '#d6c7ae') + line('M90 164Q100 170 110 164', DEEP, 3) + line('M76 128Q86 121 95 128M105 128Q114 121 124 128', SHELL, 6) + line('M172 246V112Q172 92 156 96', '#6b3a18', 8),
  thangngoc: () => person({ robe: GOLD, robe2: '#b57b22', mouth: 'M84 156Q100 178 116 156Z', hair: INK, brow: false }) + p('M36 108Q44 62 100 64Q156 62 164 108Q140 96 122 110Q104 94 84 110Q62 94 36 108Z', '#4f8a4a') + p('M100 64Q156 62 164 108Q140 96 122 110Q110 100 100 100Z', '#37693a') + line('M100 66V98M100 68L62 96M100 68L138 96', '#2a5230', 2.5) + line('M100 64Q98 48 108 42', '#37693a', 6) + line('M76 124L90 128M124 122L110 126', INK, 3),
  conqua: () => p('M40 236C30 180 52 120 96 104C94 74 124 58 146 76L190 96L148 106C152 150 142 200 108 236Z', INK) + p('M56 226C58 180 76 150 112 140C116 180 104 214 88 236Z', '#43202a') + line('M66 220Q76 178 104 158M78 230Q90 194 110 176', GREY, 2.5) + p('M146 76L190 96L146 98Z', GOLD) + dot(130, 86, 7, SHELL) + dot(131, 86, 3.6, INK) + line('M10 226Q90 246 192 222', '#5a3016', 9) + line('M84 228V240M104 228V240', GOLD, 5),
  cao: () => wolf({ fur: '#d0662a', shade: '#a84a1b', ear: INK, eye: SHELL, muzzle: SHELL }),
  haichiem: () => g('translate(-26 31) scale(.88)', person({ robe: RED, robe2: DEEP }) + p('M60 130Q48 160 56 196L70 190Q62 160 68 130Z', INK)) + g('translate(50 31) scale(.88)', person({ robe: SHELL, robe2: '#d6c2a0', collar: RED }) + p('M140 130Q152 160 144 196L130 190Q138 160 132 130Z', INK)) + star(38, 106, 11, GOLD) + star(162, 106, 11, GOLD),
  phapsu: () => person({ robe: '#23505e', robe2: '#153640', eyes: 'shut', hair: null, mouth: '' }) + p('M54 126Q58 70 100 60Q142 70 146 126Q124 100 100 102Q76 100 54 126Z', '#153640') + p('M88 78H112V98H88Z', GOLD) + line('M94 84H106M100 84V94', RED, 3) + line('M88 160H112M92 155L96 165M100 155L100 165M108 155L104 165', INK, 3) + p('M94 214V158Q100 150 106 158V214Z', SKIN, `stroke="${INK}" stroke-width="2.5"`) + p('M82 204Q100 192 122 204V230Q100 240 82 230Z', SKIN, `stroke="${INK}" stroke-width="2.5"`),
  bansoi: id => `<defs><clipPath id="${id}l"><path d="M0 0H100V250H0Z"/></clipPath><clipPath id="${id}r"><path d="M100 0H200V250H100Z"/></clipPath></defs><g clip-path="url(#${id}l)">${person({ robe: '#6b3a22' })}${conical()}</g><g clip-path="url(#${id}r)">${wolf()}</g>` + line('M100 52L95 90L104 122L96 158L103 196L98 244', RED, 4),
  masoi: () => wolf(),
  soicon: () => g('translate(22 48) scale(.78)', wolf({ fur: '#5a3a34', shade: '#432722', ear: '#e08a72', muzzle: GREY, eye: '#5a3a34' }) + dot(72, 134, 15, SHELL) + dot(128, 134, 15, SHELL) + dot(75, 136, 8, INK) + dot(125, 136, 8, INK) + dot(78, 132, 3, SHELL) + dot(128, 132, 3, SHELL)) + p('M66 214Q100 238 134 214L138 228L112 230L122 248H84L92 231L62 228Z', GOLD),
  soinguyen: () => wolf({ fur: '#2b1436', shade: '#1a0a22', eye: '#8fd6b8', ear: '#7b3a8c', muzzle: '#472556' }) + p('M82 104Q100 86 118 104Q100 122 82 104Z', '#8fd6b8') + dot(100, 104, 6, INK) + line('M18 210Q30 190 20 172Q10 156 24 142M182 210Q170 190 180 172Q190 156 176 142', '#8fd6b8', 4),
  phanboi: () => person({ robe: '#3a1a1a', robe2: INK, mouth: 'M90 162Q104 164 112 156', hair: null }) + p('M44 210C40 100 64 66 100 62C136 66 160 100 156 210L132 184C146 140 128 104 100 104C72 104 54 140 68 184Z', INK) + g('translate(98 128) scale(.46)', wolf({ fur: SHELL, shade: '#d6c2a0', muzzle: GREY, eye: INK, tooth: INK })) + line('M144 226V246', '#8b5a16', 7),
  soitrang: () => wolf({ fur: SHELL, shade: '#d5c5a9', ear: '#c98d7d', muzzle: '#fff8e8', eye: RED, nose: INK, tooth: GREY }),
  thoisao: () => person({ robe: '#2f6b4a', robe2: '#1e4a33', eyes: 'shut', mouth: '' }) + turban(RED, DEEP) + line('M66 172L186 156', '#8b5a16', 11) + line('M68 170L184 154', GOLD, 6) + dot(122, 164, 2.5, INK) + dot(138, 162, 2.5, INK) + dot(154, 160, 2.5, INK) + fist(116, 178) + fist(154, 172) + line('M34 92V60L54 54V84M168 84V56L186 50V76', INK, 4) + dot(28, 93, 7, INK) + dot(48, 86, 7, INK) + dot(162, 86, 7, INK) + dot(180, 78, 7, INK),
  chandoi: () => person({ robe: '#56616b', robe2: '#3b444c', eyes: 'sad', brow: false, mouth: 'M90 166Q100 156 110 166' }) + line('M78 128L92 123M122 128L108 123', INK, 3) + p('M40 84C24 82 24 58 44 58C46 34 84 30 92 46C108 28 142 36 142 56C166 52 172 84 148 86Z', '#4a525a') + line('M54 96L48 112M150 96L144 112M46 132L40 148M160 132L154 148M30 104L25 118M176 104L171 118', '#26566e', 4) + p('M88 146Q82 156 88 159Q94 156 88 146Z', '#5b9f95'),
  ketrom: () => p('M112 246C96 196 124 156 154 158C190 158 204 206 192 246Z', '#b98a52') + p('M154 158C190 158 204 206 192 246H160C176 214 172 180 154 158Z', '#8e6535') + line('M140 162Q154 152 168 162', INK, 5) + g('translate(-14 0)', person({ robe: INK, robe2: '#3a1a1a', collar: GREY, mouth: 'M88 158Q100 168 112 156' }) + p('M64 128Q100 118 136 128V146Q118 152 104 142H96Q82 152 64 146Z', INK) + dot(86, 137, 5, SHELL) + dot(114, 137, 5, SHELL) + dot(88, 137, 2.6, INK) + dot(116, 137, 2.6, INK) + p('M62 112Q66 78 100 78Q134 78 138 112Q100 98 62 112Z', RED)),
};
const custom = { village: () => person({ robe: '#6b3a22', robe2: '#4d2817' }), wolf: () => wolf({ fur: '#4a2524', shade: '#331616' }), third: () => person({ robe: '#38234f', robe2: '#241536', eyes: 'shut' }) + star(100, 82, 18, GOLD) };

let n = 0;
export function roleArt(id, team) {
  const uid = `a${++n}`, [f, d] = FIELD[team] ?? FIELD.village, white = id === 'soitrang';
  return `<svg viewBox="0 0 200 244" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${p('M0 0H200V244H0Z', f)}${p('M0 176Q48 142 96 168T200 150V244H0Z', d)}${dot(100, 104, 76, white ? INK : SHELL)}${dot(100, 104, 69, white ? '#4a2524' : '#e6d5b6')}${(FIG[id] ?? custom[team] ?? custom.village)(uid)}</svg>`;
}

// Card back: a Đông Sơn bronze-drum star, the same for everyone.
export function cardBack() {
  const rays = Array.from({ length: 28 }, (_, i) => `<path d="M100 66L96 54H104Z" fill="${GOLD}" transform="rotate(${i * 360 / 28} 100 140)"/>`).join('');
  return `<svg viewBox="0 0 200 280" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${p('M0 0H200V280H0Z', DEEP)}<rect x="9" y="9" width="182" height="262" rx="9" fill="none" stroke="${GOLD}" stroke-width="2.5"/>${dot(100, 140, 92, '#a92b1c')}${rays}<circle cx="100" cy="140" r="70" fill="none" stroke="${GOLD}" stroke-width="2.5"/><circle cx="100" cy="140" r="61" fill="none" stroke="${GOLD}" stroke-width="5" stroke-dasharray="2 7"/>${star(100, 140, 50, GOLD)}${star(100, 140, 27, DEEP)}${dot(100, 140, 6, GOLD)}${[[26, 26], [174, 26], [26, 254], [174, 254]].map(([x, y]) => star(x, y, 11, GOLD)).join('')}</svg>`;
}

// Front page: the wolf above a sleeping village.
export function scene() {
  const house = (x, y, s, lit) => g(`translate(${x} ${y}) scale(${s})`, p('M8 0H92V54H8Z', '#3b1212') + p('M-10 6Q18 -4 24 -36H76Q82 -4 110 6Q50 14 -10 6Z', INK) + p('M40 20H60V54H40Z', lit ? GOLD : '#1c0a0b') + p('M16 22H30V36H16ZM70 22H84V36H70Z', lit ? '#dda63a' : '#1c0a0b'));
  const bamboo = (x, h, b) => line(`M${x} 620Q${x + b * .3} ${620 - h * .5} ${x + b} ${620 - h}`, INK, 9) + [0.45, .62, .78, .93].map((t, i) => { const X = x + b * t * t, Y = 620 - h * t, k = i % 2 ? 1 : -1; return p(`M${X} ${Y}Q${X + 34 * k} ${Y - 16} ${X + 66 * k} ${Y + 12}Q${X + 30 * k} ${Y + 4} ${X} ${Y}ZM${X} ${Y}Q${X + 20 * k} ${Y + 14} ${X + 40 * k} ${Y + 44}Q${X + 10 * k} ${Y + 22} ${X} ${Y}Z`, INK); }).join('');
  return `<svg viewBox="0 0 700 620" aria-hidden="true" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c1812"/><stop offset="1" stop-color="#d4452a"/></linearGradient></defs>${p('M0 0H700V620H0Z', 'url(#sk)')}
  ${dot(350, 250, 214, '#e2b14b')}${dot(350, 250, 200, SHELL)}${dot(270, 160, 26, '#e6d5b6')}${dot(462, 190, 38, '#e6d5b6')}${dot(430, 110, 14, '#e6d5b6')}
  ${line('M30 120H150Q170 120 170 104Q170 90 154 92M66 142H210', '#e2b14b', 6)}${line('M690 168H580Q560 168 560 152Q560 138 576 140M650 190H530', '#e2b14b', 6)}
  ${g('translate(130 62) scale(2.2)', wolf({ fur: INK, shade: '#34110f' }))}
  ${p('M0 470Q120 392 262 454T520 440T700 420V620H0Z', '#6d1610')}${p('M0 520Q150 458 330 506T700 480V620H0Z', '#4a0f0c')}
  ${house(70, 478, 1.05, false)}${house(228, 500, 1.2, true)}${house(400, 490, 1.05, false)}${house(540, 470, .95, false)}
  ${p('M0 566Q180 534 360 562T700 548V620H0Z', INK)}${bamboo(24, 470, 46)}${bamboo(70, 330, -34)}${bamboo(676, 500, -56)}${bamboo(630, 340, 30)}</svg>`;
}
