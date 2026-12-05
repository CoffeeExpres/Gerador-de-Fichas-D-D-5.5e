const crTable = [
  { cr: 0, xp: 10, pb: 2, ac: 12, hp: 6, atk: 3, dmg: 2 },
  { cr: 0.125, xp: 25, pb: 2, ac: 12, hp: 9, atk: 3, dmg: 3 },
  { cr: 0.25, xp: 50, pb: 2, ac: 12, hp: 14, atk: 3, dmg: 5 },
  { cr: 0.5, xp: 100, pb: 2, ac: 12, hp: 18, atk: 3, dmg: 6 },
  { cr: 1, xp: 200, pb: 2, ac: 13, hp: 30, atk: 4, dmg: 10 },
  { cr: 2, xp: 450, pb: 2, ac: 13, hp: 45, atk: 5, dmg: 16 },
  { cr: 3, xp: 700, pb: 2, ac: 14, hp: 60, atk: 5, dmg: 22 },
  { cr: 4, xp: 1100, pb: 2, ac: 14, hp: 75, atk: 6, dmg: 28 },
  { cr: 5, xp: 1800, pb: 3, ac: 15, hp: 95, atk: 7, dmg: 35 },
  { cr: 6, xp: 2300, pb: 3, ac: 15, hp: 110, atk: 7, dmg: 41 },
  { cr: 7, xp: 2900, pb: 3, ac: 15, hp: 125, atk: 8, dmg: 47 },
  { cr: 8, xp: 3900, pb: 3, ac: 16, hp: 140, atk: 8, dmg: 53 },
  { cr: 9, xp: 5000, pb: 4, ac: 16, hp: 155, atk: 9, dmg: 59 },
  { cr: 10, xp: 5900, pb: 4, ac: 17, hp: 175, atk: 9, dmg: 65 },
  { cr: 12, xp: 8400, pb: 4, ac: 17, hp: 205, atk: 10, dmg: 77 },
  { cr: 15, xp: 13000, pb: 5, ac: 18, hp: 250, atk: 11, dmg: 95 },
  { cr: 20, xp: 25000, pb: 6, ac: 19, hp: 350, atk: 13, dmg: 130 }
];

const pointBuyCosts = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

let srdMonsters = [];
let ptWeapons = [];
let ptSpells = [];
let extractedCatalog = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
let activeModalSection = 'actions';
let activeModalTab = 'weapons';
let currentGalleryFilter = 'all';

let sheetMode = 'npc';
let pointBuyActive = false;
let currentLevel = 3;
let baseMonsterCR = null;
let baseActionCount = 0;
let baseFeatureCount = 0;
let currentPortraitDataUrl = null;

let currentCategory = 'melee';
let currentArchetypeLabel = 'Guerreiro • Humano';
let customSaves = null;
let customInit = null;
let hitDiceCount = 3;
let hitDieSize = 10;
let prevConMod = 2;
let prevDexMod = 2;
let prevStrMod = 3;

let currentAttacks = [
  { name: "Espada Longa", bonus: 5, avgDmg: 5, dice: "1d8", type: "Cortante", props: "Versátil (1d10)", mastery: "Derrubar", customText: "", isFinesse: false, heavyType: null }
];
let currentTraits = [
  { title: "Estilo de Luta: Defesa.", desc: "Recebe +1 na CA enquanto estiver usando armadura." }
];
let currentBonus = [];
let currentReactions = [];
let currentLegendary = [];
let currentPB = 2;

/* ==================== TEMA ESCURO ==================== */
function initTheme() {
  const savedTheme = localStorage.getItem('dnd55_theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    document.getElementById('themeToggleBtn').innerText = "☀️ Modo Claro";
  }
}

function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('dnd55_theme', isDark ? 'dark' : 'light');
  document.getElementById('themeToggleBtn').innerText = isDark ? "☀️ Modo Claro" : "🌙 Modo Escuro";
}

/* ==================== CONJURAÇÃO DINÂMICA (CD & ATAQUE) ==================== */
function getSpellcastingStats() {
  const attr = document.getElementById('spellAttrSelect').value || 'int';
  const score = parseInt(document.getElementById(attr).value) || 10;
  const mod = getMod(score);
  const dc = 8 + currentPB + mod;
  const atk = currentPB + mod;
  const labels = { int: 'INT', wis: 'SAB', cha: 'CAR' };
  return { attr, label: labels[attr], mod, dc, atk };
}

function updateSpellcastingHeader() {
  const st = getSpellcastingStats();
  const el = document.getElementById('spellStatsSummary');
  if (el) {
    el.innerText = "CD " + st.dc + " | Ataque " + formatMod(st.atk) + " (" + st.label + ")";
  }
}

function onSpellAttrChange() {
  updateSpellcastingHeader();
  renderTextSection('traits');
  renderTextSection('bonus');
  renderTextSection('reactions');
  renderTextSection('legendary');
  renderActions(true);
}

function formatSpellDescription(rawText, circleLabel) {
  const st = getSpellcastingStats();
  // Substitui dinamicamente qualquer ocorrência de "CD XX" pelo valor atual
  const dynamicText = (rawText || '').replace(/CD\s*\d+/gi, "CD " + st.dc);
  const prefix = circleLabel ? (circleLabel + " • ") : "";
  return '<span class="spell-badge">' + prefix + 'CD ' + st.dc + ' | Atq ' + formatMod(st.atk) + '</span> ' + dynamicText;
}

/* ==================== CARREGAMENTO DE DADOS ==================== */
async function loadLocal2024Data() {
  const statusEl = document.getElementById('srdStatus');
  try {
    const wRes = await fetch('dados/armas.json');
    if (wRes.ok) {
      const wData = await wRes.json();
      ptWeapons = wData.armas || wData || [];
    }

    const spellFiles = [
      'dados/truques.json', 'dados/circulo_1.json', 'dados/circulo_2.json',
      'dados/circulo_3.json', 'dados/circulo_4.json', 'dados/circulo_5.json',
      'dados/circulo_6.json', 'dados/circulo_7.json', 'dados/circulo_8.json',
      'dados/circulo_9.json'
    ];
    const spellPromises = spellFiles.map(f => fetch(f).then(r => r.ok ? r.json() : null).catch(() => null));
    const spellResults = await Promise.all(spellPromises);
    ptSpells = [];
    spellResults.forEach((resData, idx) => {
      if (!resData) return;
      const list = resData.magias || resData.truques || (Array.isArray(resData) ? resData : []);
      list.forEach(sp => {
        sp._circuloLabel = idx === 0 ? "Truque" : idx + "º Círculo";
        ptSpells.push(sp);
      });
    });

    statusEl.innerText = "✓ " + ptWeapons.length + " armas e " + ptSpells.length + " magias locais prontas!";
  } catch (e) {
    statusEl.innerText = "Coloque os JSONs na pasta dados/ para armas e magias.";
  }

  try {
    const mRes = await fetch('monsters.json');
    if (mRes.ok) {
      const mData = await mRes.json();
      parseMonsterData(mData);
    }
  } catch (e) {}
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      parseMonsterData(JSON.parse(e.target.result));
    } catch (err) {
      alert("Erro ao ler o arquivo JSON.");
    }
  };
  reader.readAsText(file);
}

function parseMonsterData(data) {
  srdMonsters = Object.entries(data).filter(([k]) => k !== '_info').map(([, v]) => v);
  extractedCatalog = { traits: [], actions: [], bonus: [], reactions: [], legendary: [] };
  srdMonsters.forEach(m => {
    (m.special_abilities || []).forEach(t => extractedCatalog.traits.push({ name: t.name, desc: t.desc, source: m.name }));
    (m.actions || []).forEach(a => {
      if (a.name !== 'Multiattack') extractedCatalog.actions.push({ name: a.name, desc: a.desc, source: m.name, bonus: a.attack_bonus });
    });
    (m.bonus_actions || []).forEach(b => extractedCatalog.bonus.push({ name: b.name, desc: b.desc, source: m.name }));
    (m.reactions || []).forEach(r => extractedCatalog.reactions.push({ name: r.name, desc: r.desc, source: m.name }));
    (m.legendary_actions || []).forEach(l => extractedCatalog.legendary.push({ name: l.name, desc: l.desc, source: m.name }));
  });
  document.getElementById('srdStatus').innerText = "✓ " + srdMonsters.length + " monstros + " + ptWeapons.length + " armas + " + ptSpells.length + " magias!";
  populateSRDSelect(srdMonsters);
}

function populateSRDSelect(list) {
  const select = document.getElementById('srdSelect');
  select.innerHTML = '';
  list.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.name;
    opt.innerText = m.name + " — ND " + (m.challenge_rating ?? m.cr ?? '?');
    select.appendChild(opt);
  });
}

function filterSRD() {
  const term = document.getElementById('srdSearch').value.toLowerCase();
  populateSRDSelect(srdMonsters.filter(m => m.name && m.name.toLowerCase().includes(term)));
}

/* ==================== FICHA EM BRANCO & COMPRA DE PONTOS ==================== */
function startBlankPointBuy() {
  sheetMode = 'blank';
  pointBuyActive = true;
  baseMonsterCR = null;
  customSaves = null;
  customInit = null;
  currentLevel = 1;
  currentPB = 2;
  hitDiceCount = 1;
  hitDieSize = 8;

  document.getElementById('pointBuyBar').style.display = 'flex';
  document.getElementById('spellSlotsSub').style.display = 'none';
  document.getElementById('powerLabel').innerText = "Nível / ND";

  document.getElementById('name').innerText = "Novo Personagem / NPC";
  document.getElementById('meta').innerText = "Humanoide Médio, Neutro";
  document.getElementById('ac').value = 10;
  document.getElementById('hp').value = 8;
  document.getElementById('hpFormula').innerText = "(1d8)";
  document.getElementById('speed').innerText = "9 m (30 pés)";

  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(attr => document.getElementById(attr).value = 8);
  prevStrMod = -1; prevDexMod = -1; prevConMod = -1;

  document.getElementById('skills').innerText = "Nenhuma";
  document.getElementById('resistances').innerText = "Nenhuma";
  document.getElementById('immunities').innerText = "Nenhuma";
  document.getElementById('senses').innerText = "Percepção passiva 9";
  document.getElementById('languages').innerText = "Comum";

  currentTraits = [];
  currentAttacks = [];
  currentBonus = [];
  currentReactions = [];
  currentLegendary = [];

  renderTextSection('traits');
  renderTextSection('bonus');
  renderTextSection('reactions');
  renderTextSection('legendary');
  renderActions(true);
  updatePointBuyDisplay();
}

function stepAttr(attr, delta) {
  const el = document.getElementById(attr);
  let val = parseInt(el.value) || 8;
  if (pointBuyActive) {
    const next = val + delta;
    if (next < 8 || next > 15) return;
    const spentNow = getTotalPointBuySpent();
    const costDiff = pointBuyCosts[next] - pointBuyCosts[val];
    if (spentNow + costDiff > 27) return;
  }
  el.value = Math.max(1, Math.min(30, val + delta));
  onAttributeChange(attr);
}

function getTotalPointBuySpent() {
  return ['str', 'dex', 'con', 'int', 'wis', 'cha'].reduce((sum, attr) => {
    const v = parseInt(document.getElementById(attr).value) || 8;
    return sum + (pointBuyCosts[v] ?? (v > 15 ? 9 + (v - 15) * 2 : 0));
  }, 0);
}

function updatePointBuyDisplay() {
  if (!pointBuyActive) return;
  const rem = 27 - getTotalPointBuySpent();
  const el = document.getElementById('pointsRemaining');
  el.innerText = rem + " / 27 pts";
  el.style.color = rem < 0 ? "#c53030" : rem === 0 ? "#3182ce" : "#38a169";
}

function getMod(score) { return Math.floor((score - 10) / 2); }
function formatMod(mod) { return mod >= 0 ? "+" + mod : "" + mod; }

function onAttributeChange(changedAttr) {
  const strMod = getMod(parseInt(document.getElementById('str').value) || 10);
  const dexMod = getMod(parseInt(document.getElementById('dex').value) || 10);
  const conMod = getMod(parseInt(document.getElementById('con').value) || 10);

  if (changedAttr === 'con' && conMod !== prevConMod) {
    const diff = conMod - prevConMod;
    const currentHP = parseInt(document.getElementById('hp').value) || 0;
    if (currentHP > 0) {
      document.getElementById('hp').value = Math.max(1, currentHP + (diff * hitDiceCount));
      const conTotal = conMod * hitDiceCount;
      document.getElementById('hpFormula').innerText = "(" + hitDiceCount + "d" + hitDieSize + (conTotal >= 0 ? " + " + conTotal : " - " + Math.abs(conTotal)) + ")";
    }
    prevConMod = conMod;
  }

  if (changedAttr === 'dex' && dexMod !== prevDexMod) {
    const diff = dexMod - prevDexMod;
    const currentAC = parseInt(document.getElementById('ac').value) || 10;
    document.getElementById('ac').value = Math.max(1, currentAC + diff);
    if (customInit !== null) customInit += diff;
    prevDexMod = dexMod;
  }

  if (changedAttr === 'str') prevStrMod = strMod;
  if (changedAttr === 'dex') prevDexMod = dexMod;

  updatePointBuyDisplay();
  updateSpellcastingHeader();
  // Re-renderiza todas as seções para atualizar CD/Ataque de magias dinamicamente!
  renderTextSection('traits');
  renderTextSection('bonus');
  renderTextSection('reactions');
  renderTextSection('legendary');
  renderActions(true);
}

function updateAttributes() {
  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(attr => {
    const val = parseInt(document.getElementById(attr).value) || 10;
    const mod = getMod(val);
    document.getElementById(attr + "Mod").innerText = formatMod(mod);
    let saveBonus = (customSaves && customSaves[attr] != null) ? customSaves[attr] : mod;
    document.getElementById(attr + "Save").innerText = formatMod(saveBonus);
  });

  const dexMod = getMod(parseInt(document.getElementById('dex').value) || 10);
  const initMod = customInit !== null ? customInit : dexMod;
  document.getElementById('initDisplay').innerText = formatMod(initMod) + " (" + (10 + initMod) + ")";
  updateSpellcastingHeader();
}

function recalculatePower() {
  const hp = parseInt(document.getElementById('hp').value) || 0;
  const ac = parseInt(document.getElementById('ac').value) || 0;
  const strMod = getMod(parseInt(document.getElementById('str').value) || 10);
  const dexMod = getMod(parseInt(document.getElementById('dex').value) || 10);
  const statSum = ['str', 'dex', 'con', 'int', 'wis', 'cha']
    .reduce((acc, id) => acc + getMod(parseInt(document.getElementById(id).value) || 10), 0);

  const weaponAttacks = currentAttacks.filter(a => !/multiattack|multiataque/i.test(a.name));
  const totalDmg = weaponAttacks.reduce((sum, a) => {
    const modUsed = a.isFinesse ? Math.max(strMod, dexMod) : strMod;
    return sum + Math.max(0, (a.avgDmg || 0) + ((a.customText || a.isSpell) ? 0 : modUsed));
  }, 0);

  const featuresCount = currentTraits.length + currentBonus.length + currentReactions.length + (currentLegendary.length * 1.5);

  if (hp === 0 && weaponAttacks.length === 0 && featuresCount === 0 && statSum <= 0) {
    document.getElementById('crDisplay').innerText = "ND 0 (XP 0; BP +2)";
    updateAttributes();
    return;
  }

  let exactCR = 0;
  if (sheetMode === 'monster' && baseMonsterCR !== null) {
    const addedActions = Math.max(0, currentAttacks.length - baseActionCount);
    const addedFeatures = Math.max(0, featuresCount - baseFeatureCount);
    const statDelta = statSum * 0.05;
    exactCR = Math.max(0, baseMonsterCR + (addedActions * 0.4) + (addedFeatures * 0.25) + statDelta);
  } else {
    const defScore = (hp / 24) + (Math.max(0, ac - 11) * 0.25);
    const offScore = (totalDmg / 11) + (statSum * 0.04) + (featuresCount * 0.12);
    exactCR = Math.max(0.125, Math.min(25, (defScore + offScore) / 2));
  }

  const lower = [...crTable].reverse().find(r => r.cr <= exactCR) || crTable[0];
  const upper = crTable.find(r => r.cr > exactCR) || crTable[crTable.length - 1];
  let dynamicXP = lower.xp;
  if (upper.cr > lower.cr) {
    const ratio = (exactCR - lower.cr) / (upper.cr - lower.cr);
    dynamicXP = Math.round((lower.xp + ratio * (upper.xp - lower.xp)) / 5) * 5;
  }

  if (sheetMode === 'npc') {
    currentPB = Math.floor((currentLevel - 1) / 4) + 2;
    document.getElementById('powerLabel').innerText = "Nível / ND";
    document.getElementById('crDisplay').innerText = "Nível " + currentLevel + " • ND " + exactCR.toFixed(1) + " (XP " + dynamicXP.toLocaleString('pt-BR') + "; BP +" + currentPB + ")";
  } else if (sheetMode === 'monster') {
    currentPB = lower.pb;
    document.getElementById('powerLabel').innerText = "Nível de Desafio";
    document.getElementById('crDisplay').innerText = "ND " + exactCR.toFixed(1) + " (XP " + dynamicXP.toLocaleString('pt-BR') + "; BP +" + currentPB + ")";
  } else {
    currentPB = 2;
    document.getElementById('powerLabel').innerText = "Nível / ND";
    document.getElementById('crDisplay').innerText = "ND " + exactCR.toFixed(1) + " (XP " + dynamicXP.toLocaleString('pt-BR') + "; BP +" + currentPB + ")";
  }
  updateAttributes();
}

/* ==================== GERADOR DE NPC POR NÍVEL ==================== */
const subclassesByClass = {
  fighter: ["Campeão", "Mestre de Batalha", "Cavaleiro Arcano", "Psíquico"],
  barbarian: ["Furioso", "Coração Selvagem", "Árvore do Mundo", "Zelote"],
  paladin: ["Devoção", "Glória", "Anciões", "Vingança"],
  rogue: ["Ladrão", "Assassino", "Trapaceiro Arcano", "Espadachim"],
  ranger: ["Caçador", "Senhor das Feras", "Perseguidor Obscuro", "Andarilho Feérico"],
  monk: ["Mão Aberta", "Sombra", "Elementos", "Misericórdia"],
  wizard: ["Evocação", "Abjuração", "Adivinhação", "Ilusão"],
  cleric: ["Vida", "Luz", "Guerra", "Enganação"],
  warlock: ["Ínfero", "Arquifada", "Grande Antigo", "Celestial"]
};

function updateSubclassOptions() {
  const cl = document.getElementById('classSelect').value;
  const subSel = document.getElementById('subclassSelect');
  subSel.innerHTML = '';
  (subclassesByClass[cl] || []).forEach(sub => {
    const opt = document.createElement('option');
    opt.value = sub;
    opt.innerText = sub;
    subSel.appendChild(opt);
  });
}

const speciesCatalog = {
  human: { label: "Humano", size: "Médio", speed: "9 m (30 pés)", senses: "Percepção passiva 12", res: "Nenhuma", traits: [{ title: "Versatilidade Humana.", desc: "Ganha Inspiração Heroica após Descanso Longo e um Talento de Origem extra." }] },
  elf: { label: "Elfo", size: "Médio", speed: "9 m (30 pés)", senses: "Visão no Escuro 18 m, Percepção passiva 13", res: "Nenhuma", traits: [{ title: "Ancestralidade Feérica.", desc: "Tem Vantagem em salvaguardas para evitar ou encerrar a condição Enfeitiçado." }] },
  dwarf: { label: "Anão", size: "Médio", speed: "9 m (30 pés)", senses: "Visão no Escuro 36 m, Percepção passiva 12", res: "Veneno", traits: [{ title: "Resiliência Anã.", desc: "Tem Vantagem em salvaguardas contra a condição Envenenado e +1 PV por nível." }] },
  orc: { label: "Orc", size: "Médio", speed: "9 m (30 pés)", senses: "Visão no Escuro 36 m, Percepção passiva 12", res: "Nenhuma", traits: [{ title: "Resistência Implacável (1/Descanso).", desc: "Ao cair a 0 PV sem morrer instantaneamente, volta para 1 PV no lugar." }] },
  dragonborn: { label: "Draconato", size: "Médio", speed: "9 m (30 pés)", senses: "Visão no Escuro 18 m, Percepção passiva 12", res: "Fogo", traits: [{ title: "Sopro Dracônico.", desc: "Exala cone de 4,5 m ou linha de 9 m causando 2d10 de dano elemental (CD 13 Destreza)." }] },
  tiefling: { label: "Tiefling", size: "Médio", speed: "9 m (30 pés)", senses: "Visão no Escuro 18 m, Percepção passiva 12", res: "Fogo", traits: [{ title: "Legado Infernal.", desc: "Conhece Taumaturgia, Repreensão Infernal e Escuridão conforme o nível." }] },
  goliath: { label: "Golias", size: "Médio", speed: "10,5 m (35 pés)", senses: "Percepção passiva 12", res: "Nenhuma", traits: [{ title: "Vigor de Gigante.", desc: "Usa Reação para reduzir dano sofrido em 1d12 + CON (vezes igual ao Bônus de Proficiência)." }] },
  halfling: { label: "Pequenino", size: "Pequeno", speed: "9 m (30 pés)", senses: "Percepção passiva 12", res: "Nenhuma", traits: [{ title: "Sortudo.", desc: "Pode rolar novamente qualquer 1 natural no d20." }] },
  gnome: { label: "Gnomo", size: "Pequeno", speed: "9 m (30 pés)", senses: "Visão no Escuro 18 m, Percepção passiva 12", res: "Nenhuma", traits: [{ title: "Astúcia Gnômica.", desc: "Tem Vantagem em salvaguardas de INT, SAB e CAR contra magias." }] }
};

function generateLeveledNPC() {
  sheetMode = 'npc';
  pointBuyActive = false;
  baseMonsterCR = null;
  customSaves = null;
  customInit = null;
  document.getElementById('pointBuyBar').style.display = 'none';

  const lvl = parseInt(document.getElementById('levelSelect').value) || 3;
  const spKey = document.getElementById('speciesSelect').value;
  const clKey = document.getElementById('classSelect').value;
  const subName = document.getElementById('subclassSelect').value;

  currentLevel = lvl;
  currentPB = Math.floor((lvl - 1) / 4) + 2;
  const sp = speciesCatalog[spKey];

  const classConfigs = {
    fighter: { label: "Guerreiro", cat: "melee", hd: 10, baseAC: 16, stats: [16, 14, 15, 10, 12, 10], caster: null, spellAttr: 'int', weapon: { name: "Espada Longa", avgDmg: 5, dice: "1d8", type: "Cortante", props: "Versátil (1d10)", mastery: "Derrubar", isFinesse: false } },
    barbarian: { label: "Bárbaro", cat: "melee", hd: 12, baseAC: 15, stats: [17, 14, 16, 8, 12, 10], caster: null, spellAttr: 'wis', weapon: { name: "Machado Grande", avgDmg: 7, dice: "1d12", type: "Cortante", props: "Pesada, Duas Mãos", mastery: "Trespassar", isFinesse: false, heavyType: "melee" } },
    paladin: { label: "Paladino", cat: "melee", hd: 10, baseAC: 17, stats: [16, 10, 14, 10, 12, 16], caster: "half", spellAttr: 'cha', weapon: { name: "Martelo de Guerra", avgDmg: 5, dice: "1d8", type: "Concussão", props: "Versátil (1d10)", mastery: "Empurrar", isFinesse: false } },
    rogue: { label: "Ladino", cat: "agile", hd: 8, baseAC: 15, stats: [10, 17, 14, 13, 12, 14], caster: null, spellAttr: 'int', weapon: { name: "Rapieira", avgDmg: 5, dice: "1d8", type: "Perfurante", props: "Acuidade", mastery: "Vexar", isFinesse: true } },
    ranger: { label: "Patrulheiro", cat: "agile", hd: 10, baseAC: 15, stats: [12, 17, 14, 11, 15, 10], caster: "half", spellAttr: 'wis', weapon: { name: "Arco Longo", avgDmg: 5, dice: "1d8", type: "Perfurante", props: "Munição, Pesada, Duas Mãos", mastery: "Lentidão", isFinesse: true, heavyType: "ranged" } },
    monk: { label: "Monge", cat: "agile", hd: 8, baseAC: 16, stats: [11, 17, 14, 10, 16, 10], caster: null, spellAttr: 'wis', weapon: { name: "Golpe Desarmado", avgDmg: 5, dice: "1d8", type: "Concussão", props: "Acuidade", mastery: "Derrubar", isFinesse: true } },
    wizard: { label: "Mago", cat: "caster", hd: 6, baseAC: 13, stats: [8, 14, 13, 17, 14, 11], caster: "full", spellAttr: 'int', weapon: { name: "Raio de Fogo", isSpell: true, spellCircle: "Truque", spellRawDesc: "Lança um dardo de fogo contra uma criatura ou objeto dentro de 36 m. Acerto: 1d10 de dano de Fogo (aumenta nos níveis 5, 11 e 17)." } },
    cleric: { label: "Clérigo", cat: "caster", hd: 8, baseAC: 16, stats: [14, 10, 15, 11, 17, 13], caster: "full", spellAttr: 'wis', weapon: { name: "Chama Sagrada", isSpell: true, spellCircle: "Truque", spellRawDesc: "Chamas radiantes descem sobre uma criatura visível a até 18 m. Salvaguarda de Destreza CD 13 ou sofre 1d8 de dano Radiante (ignora cobertura)." } },
    warlock: { label: "Bruxo", cat: "caster", hd: 8, baseAC: 14, stats: [10, 14, 14, 12, 12, 17], caster: "pact", spellAttr: 'cha', weapon: { name: "Rajada Mística", isSpell: true, spellCircle: "Truque", spellRawDesc: "Feixe de energia crepitante a até 36 m. Acerto: 1d10 de dano de Energia." } }
  };

  const cfg = classConfigs[clKey];
  currentCategory = cfg.cat;
  currentArchetypeLabel = cfg.label + (lvl >= 3 ? " (" + subName + ")" : "") + " Nv." + lvl + " • " + sp.label;
  document.getElementById('spellAttrSelect').value = cfg.spellAttr;

  const asiCount = Math.floor(lvl / 4) + (lvl >= 19 ? 1 : 0);
  const [s, d, c, i, w, ch] = cfg.stats.map((val, idx) => idx === 2 ? val : Math.min(20, val + asiCount));

  document.getElementById('str').value = s;
  document.getElementById('dex').value = d;
  document.getElementById('con').value = c;
  document.getElementById('int').value = i;
  document.getElementById('wis').value = w;
  document.getElementById('cha').value = ch;
  prevStrMod = getMod(s); prevDexMod = getMod(d); prevConMod = getMod(c);

  hitDiceCount = lvl;
  hitDieSize = cfg.hd;
  const conMod = getMod(c);
  const avgDie = (cfg.hd / 2) + 1;
  const hp = Math.max(6, Math.round((cfg.hd + conMod) + ((lvl - 1) * (avgDie + conMod))));

  const names = ["Valen", "Lyra", "Thorin", "Kaelen", "Seraphina", "Draven", "Mirella", "Garrick", "Isolde"];
  const rName = names[Math.floor(Math.random() * names.length)];
  document.getElementById('name').innerText = rName + " — " + cfg.label + (lvl >= 3 ? " (" + subName + ")" : "");
  document.getElementById('meta').innerText = "Humanoide (" + sp.label + ") " + sp.size + ", Nível " + lvl;
  document.getElementById('ac').value = cfg.baseAC + Math.floor(lvl / 6);
  document.getElementById('hp').value = hp;
  document.getElementById('hpFormula').innerText = "(" + lvl + "d" + cfg.hd + " + " + (lvl * conMod) + ")";
  document.getElementById('speed').innerText = sp.speed;
  document.getElementById('skills').innerText = "Percepção +" + (getMod(w) + currentPB) + ", Atletismo +" + (getMod(s) + currentPB);
  document.getElementById('resistances').innerText = sp.res;
  document.getElementById('immunities').innerText = (clKey === 'monk' && lvl >= 10) ? "Veneno, Doença" : "Nenhuma";
  document.getElementById('senses').innerText = sp.senses;
  document.getElementById('languages').innerText = "Comum";

  currentTraits = JSON.parse(JSON.stringify(sp.traits));
  currentBonus = [];
  currentReactions = [];
  currentLegendary = [];

  if (lvl >= 1) currentTraits.push({ title: "Maestria em Arma (" + cfg.label + ").", desc: "Aplica a propriedade de maestria (" + (cfg.weapon.mastery || "Arcana") + ") ao acertar." });
  if (lvl >= 2) {
    if (clKey === 'fighter') currentTraits.push({ title: "Surto de Ação (1/Descanso).", desc: "Realiza uma ação adicional no turno." });
    if (clKey === 'rogue') currentBonus.push({ title: "Ação Ardilosa.", desc: "Realiza Disparada, Desengajar ou Esconder-se como Ação Bônus." });
    if (clKey === 'monk') currentBonus.push({ title: "Rajada de Golpes.", desc: "Gasta 1 ponto de Foco para realizar dois golpes desarmados." });
  }
  if (lvl >= 3) currentTraits.push({ title: "Subclasse: " + subName + " (Nível " + lvl + ").", desc: "Possui as características de " + subName + " de nível " + lvl + "." });
  if (lvl >= 5 && ['fighter', 'barbarian', 'paladin', 'ranger', 'monk'].includes(clKey)) {
    const numAtks = (clKey === 'fighter' && lvl >= 11) ? 3 : 2;
    currentTraits.push({ title: "Ataque Extra.", desc: "Realiza " + numAtks + " ataques sempre que usa a ação Atacar." });
  }
  if (clKey === 'rogue') {
    const sneakDice = Math.ceil(lvl / 2);
    currentTraits.push({ title: "Ataque Furtivo (" + sneakDice + "d6).", desc: "Causa " + sneakDice + "d6 de dano extra 1/turno com Vantagem ou aliado adjacente." });
  }

  const slotsSub = document.getElementById('spellSlotsSub');
  if (cfg.caster) {
    slotsSub.style.display = 'block';
    let slotSummary = "";
    if (cfg.caster === 'pact') {
      const pactSlots = lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 2 ? 2 : 1;
      const pactCircle = Math.min(5, Math.ceil(lvl / 2));
      slotSummary = "Magia de Pacto: " + pactSlots + " espaços de " + pactCircle + "º Círculo (Descanso Curto)";
    } else if (cfg.caster === 'full') {
      slotSummary = "Conjurador Completo: Espaços até o " + Math.min(9, Math.ceil(lvl / 2)) + "º Círculo";
    } else {
      slotSummary = "Meio-Conjurador: Espaços até o " + Math.min(5, Math.ceil(lvl / 4)) + "º Círculo";
    }
    slotsSub.innerText = slotSummary;
  } else {
    slotsSub.style.display = 'none';
  }

  if (cfg.weapon.isSpell) {
    currentAttacks = [{
      name: cfg.weapon.name,
      isSpell: true,
      spellCircle: cfg.weapon.spellCircle,
      spellRawDesc: cfg.weapon.spellRawDesc,
      avgDmg: 8
    }];
  } else {
    const bestMod = cfg.weapon.isFinesse ? Math.max(getMod(s), getMod(d)) : getMod(s);
    currentAttacks = [{
      name: cfg.weapon.name, bonus: bestMod + currentPB, avgDmg: cfg.weapon.avgDmg, dice: cfg.weapon.dice,
      type: cfg.weapon.type, props: cfg.weapon.props, mastery: cfg.weapon.mastery,
      customText: "", isFinesse: cfg.weapon.isFinesse, heavyType: cfg.weapon.heavyType || null
    }];
  }

  renderTextSection('traits');
  renderTextSection('bonus');
  renderTextSection('reactions');
  renderTextSection('legendary');
  renderActions(true);
}

/* ==================== MODAL DE ARMAS, MAGIAS & HABILIDADES ==================== */
function openPicker(section) {
  activeModalSection = section;
  const titles = { traits: "Adicionar Característica", actions: "Adicionar Arma ou Magia", bonus: "Adicionar Ação Bônus", reactions: "Adicionar Reação", legendary: "Adicionar Ação Lendária" };
  document.getElementById('modalTitle').innerText = titles[section];
  document.getElementById('modalSearch').value = '';
  document.getElementById('pickerModal').style.display = 'flex';
  switchModalTab(section === 'actions' ? 'weapons' : 'catalog');
}

function closePicker() { document.getElementById('pickerModal').style.display = 'none'; }

function switchModalTab(tab) {
  activeModalTab = tab;
  ['tabWeapons', 'tabSpells', 'tabCatalog'].forEach(id => document.getElementById(id).classList.toggle('active', id.toLowerCase().includes(tab)));
  filterModalItems();
}

function filterModalItems() {
  const term = document.getElementById('modalSearch').value.toLowerCase();
  const listEl = document.getElementById('modalList');
  listEl.innerHTML = '';

  if (activeModalTab === 'weapons') {
    const filtered = ptWeapons.filter(w => w.nome.toLowerCase().includes(term) || (w.propriedades && w.propriedades.toLowerCase().includes(term)) || (w.maestria && w.maestria.toLowerCase().includes(term)));
    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="padding:15px; color:var(--text-muted);">Nenhuma arma encontrada na pasta dados/armas.json. Use "+ Em Branco" se quiser criar manualmente.</div>';
      return;
    }
    filtered.forEach(w => {
      const card = document.createElement('div');
      card.className = 'catalog-card';
      card.innerHTML = '<div><span class="catalog-title">' + w.nome + '</span><span class="catalog-source">(' + w.categoria + ')</span></div><div class="catalog-desc"><strong>Dano:</strong> ' + w.dano + ' • <strong>Propriedades:</strong> ' + (w.propriedades || 'Nenhuma') + ' • <strong>Maestria:</strong> ' + (w.maestria || '-') + '</div>';
      card.onclick = () => insertPTWeapon(w);
      listEl.appendChild(card);
    });
  } else if (activeModalTab === 'spells') {
    const filtered = ptSpells.filter(s => (s.nome && s.nome.toLowerCase().includes(term)) || (s._circuloLabel && s._circuloLabel.toLowerCase().includes(term))).slice(0, 60);
    if (filtered.length === 0) {
      listEl.innerHTML = '<div style="padding:15px; color:var(--text-muted);">Nenhuma magia encontrada na pasta dados/.</div>';
      return;
    }
    filtered.forEach(sp => {
      const card = document.createElement('div');
      card.className = 'catalog-card';
      const desc = sp.descricao || sp.efeito || '';
      card.innerHTML = '<div><span class="catalog-title">' + sp.nome + '</span><span class="catalog-source">(' + sp._circuloLabel + ' • ' + (sp.escola || '') + ')</span></div><div class="catalog-desc">' + desc.slice(0, 220) + '...</div>';
      card.onclick = () => insertPTSpell(sp);
      listEl.appendChild(card);
    });
  } else if (activeModalTab === 'catalog') {
    const list = extractedCatalog[activeModalSection] || [];
    if (list.length === 0) {
      listEl.innerHTML = '<div style="padding:15px; color:var(--text-muted);">Importe o <strong>monsters.json</strong> ou clique em <strong>"+ Em Branco"</strong>.</div>';
      return;
    }
    list.filter(i => i.name.toLowerCase().includes(term) || i.desc.toLowerCase().includes(term)).slice(0, 40).forEach(item => {
      const card = document.createElement('div');
      card.className = 'catalog-card';
      card.innerHTML = '<div><span class="catalog-title">' + item.name + '</span><span class="catalog-source">(' + item.source + ')</span></div><div class="catalog-desc">' + item.desc + '</div>';
      card.onclick = () => {
        if (activeModalSection === 'actions') {
          currentAttacks.push({ name: item.name, bonus: 5, avgDmg: 8, dice: '', type: '', props: '', mastery: '', customText: item.desc, isFinesse: false, heavyType: null });
          renderActions(true);
        } else {
          const map = { traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary };
          map[activeModalSection].push({ title: item.name + ".", desc: item.desc });
          renderTextSection(activeModalSection);
          recalculatePower();
        }
        closePicker();
      };
      listEl.appendChild(card);
    });
  }
}

function insertPTWeapon(w) {
  const props = w.propriedades || '';
  const isFinesse = /acuidade/i.test(props);
  const isRanged = /distância|munição/i.test(w.categoria + " " + props);
  const isHeavy = /pesada/i.test(props);
  const diceMatch = (w.dano || '1d6').match(/(\d+)d(\d+)/);
  const avgDmg = diceMatch ? Math.round(parseInt(diceMatch[1]) * ((parseInt(diceMatch[2]) / 2) + 0.5)) : 4;
  const dmgParts = (w.dano || '1d6 Cortante').split(' ');

  currentAttacks.push({
    name: w.nome, bonus: 0, avgDmg: avgDmg, dice: dmgParts[0] || '1d6', type: dmgParts.slice(1).join(' ') || 'Físico',
    props: props, mastery: w.maestria || '', customText: "", isFinesse: isFinesse, heavyType: isHeavy ? (isRanged ? 'ranged' : 'melee') : null
  });
  renderActions(true);
  closePicker();
}

function insertPTSpell(sp) {
  const rawDesc = sp.descricao || sp.efeito || '';
  if (activeModalSection === 'actions') {
    currentAttacks.push({
      name: sp.nome,
      isSpell: true,
      spellCircle: sp._circuloLabel,
      spellRawDesc: rawDesc,
      avgDmg: 10
    });
    renderActions(true);
  } else {
    const map = { traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary };
    map[activeModalSection].push({
      title: sp.nome + ".",
      isSpell: true,
      spellCircle: sp._circuloLabel,
      spellRawDesc: rawDesc,
      desc: rawDesc
    });
    renderTextSection(activeModalSection);
    recalculatePower();
  }
  closePicker();
}

function addBlankItem() {
  if (activeModalSection === 'actions') {
    currentAttacks.push({ name: "Novo Ataque", bonus: 0, avgDmg: 5, dice: "1d8", type: "Cortante", props: "", mastery: "", customText: "", isFinesse: false, heavyType: null });
    renderActions(true);
  } else {
    const map = { traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary };
    map[activeModalSection].push({ title: "Nova Habilidade.", desc: "Clique para editar a descrição." });
    renderTextSection(activeModalSection);
    recalculatePower();
  }
  closePicker();
}

/* ==================== RENDERIZAÇÃO DE SEÇÕES ==================== */
function renderTextSection(type) {
  const map = {
    traits: { list: currentTraits, el: 'traitsContainer', empty: '<div style="color:var(--text-muted); font-size:0.84rem;">Nenhuma característica.</div>' },
    bonus: { list: currentBonus, el: 'bonusContainer', empty: '<div style="color:var(--text-muted); font-size:0.84rem;">Nenhuma ação bônus.</div>' },
    reactions: { list: currentReactions, el: 'reactionsContainer', empty: '<div style="color:var(--text-muted); font-size:0.84rem;">Nenhuma reação.</div>' },
    legendary: { list: currentLegendary, el: 'legendaryContainer', empty: '<div style="color:var(--text-muted); font-size:0.84rem;">Não possui ações lendárias.</div>' }
  };
  const target = map[type];
  const container = document.getElementById(target.el);
  if (!container) return;
  container.innerHTML = '';

  if (target.list.length === 0) {
    container.innerHTML = target.empty;
    return;
  }

  target.list.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'action-item';
    const descHtml = item.isSpell
      ? formatSpellDescription(item.spellRawDesc || item.desc, item.spellCircle)
      : item.desc;

    div.innerHTML = '<div class="action-text" contenteditable="true" onblur="syncEditedBlock(\'' + type + '\', ' + idx + ', this)"><span class="action-name">' + item.title + '</span> ' + descHtml + '</div><button class="remove-btn" onclick="removeTextBlock(\'' + type + '\', ' + idx + ')">✕</button>';
    container.appendChild(div);
  });
}

function syncEditedBlock(type, idx, el) {
  const map = { traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary };
  const item = map[type][idx];
  const txt = el.innerText.trim();
  const dot = txt.indexOf('.');
  if (dot !== -1) {
    item.title = txt.slice(0, dot + 1);
    const body = txt.slice(dot + 1).trim();
    if (item.isSpell) {
      // Remove o prefixo da badge caso o usuário tenha editado o texto diretamente
      item.spellRawDesc = body.replace(/^.*?\|\s*Atq\s*[+-]?\d+\s*/i, '').trim();
    } else {
      item.desc = body;
    }
  } else {
    if (item.isSpell) item.spellRawDesc = txt;
    else item.desc = txt;
  }
  recalculatePower();
}

function removeTextBlock(type, idx) {
  const map = { traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary };
  map[type].splice(idx, 1);
  renderTextSection(type);
  recalculatePower();
}

function renderActions(skipAutoMulti = false) {
  const container = document.getElementById('actionsContainer');
  container.innerHTML = '';

  const strScore = parseInt(document.getElementById('str').value) || 10;
  const dexScore = parseInt(document.getElementById('dex').value) || 10;
  const strMod = getMod(strScore);
  const dexMod = getMod(dexScore);

  if (currentAttacks.length === 0) {
    container.innerHTML = '<div style="color:var(--text-muted); font-size:0.84rem;">Nenhuma ação ou ataque adicionado.</div>';
    recalculatePower();
    return;
  }

  currentAttacks.forEach((atk, index) => {
    const div = document.createElement('div');
    div.className = 'action-item';

    let bodyText = '';
    if (atk.isSpell) {
      bodyText = '<span class="action-name">' + atk.name + '.</span> ' + formatSpellDescription(atk.spellRawDesc || atk.customText, atk.spellCircle);
    } else if (atk.customText) {
      bodyText = '<span class="action-name">' + atk.name + '.</span> ' + atk.customText;
    } else {
      let warnHtml = '';
      if (atk.heavyType === 'melee' && strScore < 13) warnHtml = '<span class="warn-badge">⚠️ Desvantagem (Req. Força 13+)</span>';
      else if (atk.heavyType === 'ranged' && dexScore < 13) warnHtml = '<span class="warn-badge">⚠️ Desvantagem (Req. Destreza 13+)</span>';

      const masteryHtml = atk.mastery ? '<span class="mastery-tag">Maestria: ' + atk.mastery + '</span>' : '';
      const usedMod = atk.isFinesse ? Math.max(strMod, dexMod) : strMod;
      const hitBonus = usedMod + currentPB;
      const finalDmg = Math.max(1, (atk.avgDmg || 4) + usedMod);
      const modSuffix = usedMod >= 0 ? " + " + usedMod : " - " + Math.abs(usedMod);

      bodyText = '<span class="action-name">' + atk.name + '.</span> <em>Jogada de Ataque:</em> ' + formatMod(hitBonus) + '. <em>Acerto:</em> ' + finalDmg + ' (' + atk.dice + modSuffix + ') de dano ' + atk.type + '.' + masteryHtml + warnHtml;
    }

    div.innerHTML = '<div class="action-text" contenteditable="true" onblur="syncEditedAction(' + index + ', this)">' + bodyText + '</div><button class="remove-btn" onclick="removeAttack(' + index + ')">✕</button>';
    container.appendChild(div);
  });

  recalculatePower();
}

function syncEditedAction(index, el) {
  const atk = currentAttacks[index];
  if (!atk) return;
  const txt = el.innerText.trim();
  const dot = txt.indexOf('.');
  if (dot !== -1) {
    atk.name = txt.slice(0, dot).trim();
    const rest = txt.slice(dot + 1).trim();
    if (atk.isSpell) {
      atk.spellRawDesc = rest.replace(/^.*?\|\s*Atq\s*[+-]?\d+\s*/i, '').trim();
    } else if (atk.customText) {
      atk.customText = rest;
    }
  }
}

function removeAttack(index) {
  currentAttacks.splice(index, 1);
  renderActions(true);
}

/* ==================== CARREGAR MONSTRO DO BESTIÁRIO (ND) ==================== */
function loadFromSRD() {
  const selectedName = document.getElementById('srdSelect').value;
  const m = srdMonsters.find(item => item.name === selectedName);
  if (!m) return;

  sheetMode = 'monster';
  pointBuyActive = false;
  document.getElementById('pointBuyBar').style.display = 'none';
  document.getElementById('spellSlotsSub').style.display = 'none';

  currentCategory = 'monster';
  currentArchetypeLabel = "Monstro SRD • " + (m.type || 'Criatura');

  document.getElementById('name').innerText = m.name;
  document.getElementById('meta').innerText = ((m.size || '') + " " + (m.type || '') + ", " + (m.alignment || '')).trim();
  document.getElementById('ac').value = m.armor_class || 12;
  document.getElementById('hp').value = m.hit_points || 30;
  document.getElementById('hpFormula').innerText = m.hit_dice ? "(" + m.hit_dice + ")" : '';

  if (m.hit_dice) {
    const hdMatch = m.hit_dice.match(/(\d+)d(\d+)/);
    if (hdMatch) { hitDiceCount = parseInt(hdMatch[1]); hitDieSize = parseInt(hdMatch[2]); }
  }

  document.getElementById('speed').innerText = typeof m.speed === 'object' ? Object.entries(m.speed).map(([k,v]) => k + " " + v + " ft.").join(', ') : (m.speed || '30 ft.');
  document.getElementById('str').value = m.strength || 10;
  document.getElementById('dex').value = m.dexterity || 10;
  document.getElementById('con').value = m.constitution || 10;
  document.getElementById('int').value = m.intelligence || 10;
  document.getElementById('wis').value = m.wisdom || 10;
  document.getElementById('cha').value = m.charisma || 10;

  prevStrMod = getMod(m.strength || 10); prevDexMod = getMod(m.dexterity || 10); prevConMod = getMod(m.constitution || 10);
  customSaves = { str: m.strength_save, dex: m.dexterity_save, con: m.constitution_save, int: m.intelligence_save, wis: m.wisdom_save, cha: m.charisma_save };
  customInit = m.initiative !== undefined ? m.initiative : null;

  document.getElementById('skills').innerText = m.skills && Object.keys(m.skills).length > 0 ? Object.entries(m.skills).map(([k, v]) => k + " +" + v).join(', ') : 'Nenhuma';
  document.getElementById('resistances').innerText = m.damage_resistances || 'Nenhuma';
  const immList = [m.damage_immunities, m.condition_immunities].filter(Boolean);
  document.getElementById('immunities').innerText = immList.length > 0 ? immList.join('; ') : 'Nenhuma';
  document.getElementById('senses').innerText = m.senses || 'Percepção passiva 10';
  document.getElementById('languages').innerText = m.languages || 'Nenhum';

  currentTraits = (m.special_abilities || []).map(t => ({ title: t.name + ".", desc: t.desc || '' }));
  currentBonus = (m.bonus_actions || []).map(b => ({ title: b.name + ".", desc: b.desc || '' }));
  currentReactions = (m.reactions || []).map(r => ({ title: r.name + ".", desc: r.desc || '' }));
  currentLegendary = (m.legendary_actions || []).map(l => ({ title: l.name + ".", desc: l.desc || '' }));

  currentAttacks = (m.actions || []).map(a => {
    const descText = a.desc || '';
    const dmgMatch = descText.match(/(\d+)\s*\(/);
    return { name: a.name, bonus: a.attack_bonus || 5, avgDmg: dmgMatch ? parseInt(dmgMatch[1]) : 8, dice: '', type: '', props: '', mastery: '', customText: descText, isFinesse: false, heavyType: null };
  });

  const rawCR = String(m.challenge_rating ?? m.cr ?? '3');
  if (rawCR === '1/8') baseMonsterCR = 0.125;
  else if (rawCR === '1/4') baseMonsterCR = 0.25;
  else if (rawCR === '1/2') baseMonsterCR = 0.5;
  else baseMonsterCR = parseFloat(rawCR) || 3;

  baseActionCount = currentAttacks.length;
  baseFeatureCount = currentTraits.length + currentBonus.length + currentReactions.length + currentLegendary.length;

  renderTextSection('traits'); renderTextSection('bonus'); renderTextSection('reactions'); renderTextSection('legendary');
  renderActions(true);
}

/* ==================== RETRATO: UPLOAD, GERAR IMAGEM & EXPORTAR PNG ==================== */
function setPortrait(dataUrl) {
  currentPortraitDataUrl = dataUrl;
  const box = document.getElementById('portraitBox');
  const img = document.getElementById('portraitImg');
  if (dataUrl) {
    img.src = dataUrl;
    box.style.display = 'block';
  } else {
    img.removeAttribute('src');
    box.style.display = 'none';
  }
}

function removePortrait() {
  setPortrait(null);
}

function handlePortraitUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    setPortrait(e.target.result);
  };
  reader.readAsDataURL(file);
}

async function generatePortraitImage() {
  const btn = document.getElementById('genImgBtn');
  const nameText = document.getElementById('name').innerText.trim();
  const metaText = document.getElementById('meta').innerText.trim();
  const prompt = encodeURIComponent("D&D 5e fantasy RPG character portrait, detailed digital painting, dramatic lighting: " + nameText + ", " + metaText);
  const seed = Math.floor(Math.random() * 999999);
  const url = "https://image.pollinations.ai/prompt/" + prompt + "?width=512&height=512&nologo=true&seed=" + seed;

  btn.innerText = "⏳ Gerando...";
  btn.disabled = true;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Falha ao gerar imagem");
    const blob = await res.blob();
    const reader = new FileReader();
    reader.onloadend = () => {
      setPortrait(reader.result);
      btn.innerText = "✨ Gerar Imagem";
      btn.disabled = false;
    };
    reader.readAsDataURL(blob);
  } catch (err) {
    alert("Não foi possível gerar a arte online agora. Tente novamente ou envie uma imagem do seu dispositivo.");
    btn.innerText = "✨ Gerar Imagem";
    btn.disabled = false;
  }
}

async function exportStatblockPNG() {
  const btn = document.getElementById('exportPngBtn');
  const card = document.getElementById('statblock');
  if (typeof html2canvas === 'undefined') {
    alert("Biblioteca de exportação ainda carregando. Tente novamente em 2 segundos.");
    return;
  }

  btn.innerText = "⏳ Gerando PNG...";
  btn.disabled = true;
  card.classList.add('capturing');

  try {
    const canvas = await html2canvas(card, {
      scale: 2,
      useCORS: true,
      backgroundColor: null
    });
    const rawName = document.getElementById('name').innerText.trim() || 'ficha-dnd55';
    const safeName = rawName.toLowerCase().replace(/[^a-z0-9\u00C0-\u017F]+/gi, '-').replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.download = (safeName || 'ficha-dnd55') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  } catch (e) {
    alert("Erro ao exportar imagem PNG da ficha.");
  } finally {
    card.classList.remove('capturing');
    btn.innerText = "📸 Baixar Ficha (PNG)";
    btn.disabled = false;
  }
}

/* ==================== TRADUÇÃO EM LOTE ==================== */
async function translateBatch(textsArray) {
  if (!textsArray.some(t => t && t.trim().length > 1)) return textsArray;
  try {
    const joined = textsArray.map(t => t || "").join("\n|||\n");
    const host = "https://translate.googleapis.com";
    const url = host + "/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=" + encodeURIComponent(joined);
    const res = await fetch(url);
    const data = await res.json();
    const parts = data[0].map(c => c[0]).join('').split(/\s*\|\|\|\s*/);
    return textsArray.map((orig, i) => parts[i] ? parts[i].trim() : orig);
  } catch (e) { return textsArray; }
}

async function translateCurrentSheet() {
  const btn = document.getElementById('translateBtn');
  btn.innerText = "⏳ Traduzindo...";
  btn.disabled = true;
  try {
    const fields = ['name', 'meta', 'speed', 'resistances', 'immunities', 'senses', 'languages'];
    const translated = await translateBatch(fields.map(id => document.getElementById(id).innerText));
    fields.forEach((id, i) => document.getElementById(id).innerText = translated[i]);

    const blocks = [...currentTraits, ...currentBonus, ...currentReactions, ...currentLegendary];
    if (blocks.length > 0) {
      const titles = await translateBatch(blocks.map(b => b.title));
      const descs = await translateBatch(blocks.map(b => b.isSpell ? b.spellRawDesc : b.desc));
      blocks.forEach((b, i) => {
        b.title = titles[i];
        if (b.isSpell) b.spellRawDesc = descs[i];
        else b.desc = descs[i];
      });
    }
    if (currentAttacks.length > 0) {
      const names = await translateBatch(currentAttacks.map(a => a.name));
      const texts = await translateBatch(currentAttacks.map(a => a.isSpell ? (a.spellRawDesc || "") : (a.customText || "")));
      currentAttacks.forEach((a, i) => {
        a.name = names[i];
        if (a.isSpell) a.spellRawDesc = texts[i];
        else if (a.customText) a.customText = texts[i];
      });
    }
    renderTextSection('traits'); renderTextSection('bonus'); renderTextSection('reactions'); renderTextSection('legendary');
    renderActions(true);
  } finally {
    btn.innerText = "🌐 Traduzir Ficha";
    btn.disabled = false;
  }
}

/* ==================== GALERIA & SALVAMENTO LOCAL ==================== */
function switchView(view) {
  document.getElementById('editorView').style.display = view === 'editor' ? 'flex' : 'none';
  document.getElementById('galleryView').style.display = view === 'gallery' ? 'block' : 'none';
  document.getElementById('navEditor').classList.toggle('active', view === 'editor');
  document.getElementById('navGallery').classList.toggle('active', view === 'gallery');
  if (view === 'gallery') renderGallery();
}

function saveCurrent() {
  const saved = JSON.parse(localStorage.getItem('dnd55_npcs') || '[]');
  saved.push({
    id: Date.now(),
    name: document.getElementById('name').innerText,
    meta: document.getElementById('meta').innerText,
    archetype: currentArchetypeLabel,
    category: currentCategory,
    crLabel: document.getElementById('crDisplay').innerText,
    ac: document.getElementById('ac').value,
    hp: document.getElementById('hp').value,
    hpFormula: document.getElementById('hpFormula').innerText,
    speed: document.getElementById('speed').innerText,
    skills: document.getElementById('skills').innerText,
    resistances: document.getElementById('resistances').innerText,
    immunities: document.getElementById('immunities').innerText,
    senses: document.getElementById('senses').innerText,
    languages: document.getElementById('languages').innerText,
    spellAttr: document.getElementById('spellAttrSelect').value,
    portrait: currentPortraitDataUrl,
    str: document.getElementById('str').value, dex: document.getElementById('dex').value, con: document.getElementById('con').value,
    int: document.getElementById('int').value, wis: document.getElementById('wis').value, cha: document.getElementById('cha').value,
    attacks: currentAttacks, traits: currentTraits, bonus: currentBonus, reactions: currentReactions, legendary: currentLegendary
  });
  localStorage.setItem('dnd55_npcs', JSON.stringify(saved));
  updateSavedCount();
  alert("Ficha salva em 'Meus NPCs Salvos'!");
}

function updateSavedCount() { document.getElementById('savedCount').innerText = JSON.parse(localStorage.getItem('dnd55_npcs') || '[]').length; }
function setGalleryFilter(cat, btnEl) { currentGalleryFilter = cat; document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active')); btnEl.classList.add('active'); renderGallery(); }

function renderGallery() {
  const saved = JSON.parse(localStorage.getItem('dnd55_npcs') || '[]');
  const term = document.getElementById('gallerySearch').value.toLowerCase();
  const listEl = document.getElementById('galleryList');
  listEl.innerHTML = '';
  const filtered = saved.filter(npc => (currentGalleryFilter === 'all' || npc.category === currentGalleryFilter) && (npc.name.toLowerCase().includes(term) || (npc.archetype && npc.archetype.toLowerCase().includes(term))));
  if (filtered.length === 0) { listEl.innerHTML = '<div style="background:var(--bg-panel); padding:24px; border-radius:8px; text-align:center; color:var(--text-muted);">Nenhum NPC encontrado neste filtro.</div>'; return; }
  filtered.forEach(npc => {
    const card = document.createElement('div');
    card.className = 'npc-row-card';
    const thumbHtml = npc.portrait ? '<img src="' + npc.portrait + '" class="npc-row-thumb">' : '';
    card.innerHTML = '<div class="npc-row-info" onclick="loadNPCFromGallery(' + npc.id + ')">' + thumbHtml + '<div><div class="npc-row-title">' + npc.name + '</div><div class="npc-row-sub">' + (npc.archetype || npc.meta) + ' • CA ' + npc.ac + ' • PV ' + npc.hp + '</div></div></div><div class="npc-row-badges"><span class="cr-pill">' + (npc.crLabel ? npc.crLabel.split('(')[0].trim() : 'ND ?') + '</span><button class="small" style="background:#2b6cb0;" onclick="loadNPCFromGallery(' + npc.id + ')">Abrir</button><button class="small" style="background:#c53030;" onclick="deleteNPC(' + npc.id + ')">X</button></div>';
    listEl.appendChild(card);
  });
}

function loadNPCFromGallery(id) {
  const npc = JSON.parse(localStorage.getItem('dnd55_npcs') || '[]').find(item => item.id === id);
  if (!npc) return;
  pointBuyActive = false;
  document.getElementById('pointBuyBar').style.display = 'none';
  document.getElementById('name').innerText = npc.name;
  document.getElementById('meta').innerText = npc.meta;
  document.getElementById('ac').value = npc.ac;
  document.getElementById('hp').value = npc.hp;
  if (npc.hpFormula) document.getElementById('hpFormula').innerText = npc.hpFormula;
  if (npc.speed) document.getElementById('speed').innerText = npc.speed;
  if (npc.skills) document.getElementById('skills').innerText = npc.skills;
  if (npc.resistances) document.getElementById('resistances').innerText = npc.resistances;
  if (npc.immunities) document.getElementById('immunities').innerText = npc.immunities;
  if (npc.senses) document.getElementById('senses').innerText = npc.senses;
  if (npc.languages) document.getElementById('languages').innerText = npc.languages;
  if (npc.spellAttr) document.getElementById('spellAttrSelect').value = npc.spellAttr;
  setPortrait(npc.portrait || null);

  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(k => document.getElementById(k).value = npc[k]);
  currentAttacks = npc.attacks || [];
  currentTraits = npc.traits || [];
  currentBonus = npc.bonus || [];
  currentReactions = npc.reactions || [];
  currentLegendary = npc.legendary || [];

  renderTextSection('traits'); renderTextSection('bonus'); renderTextSection('reactions'); renderTextSection('legendary');
  renderActions(true);
  switchView('editor');
}

function deleteNPC(id) { localStorage.setItem('dnd55_npcs', JSON.stringify(JSON.parse(localStorage.getItem('dnd55_npcs') || '[]').filter(i => i.id !== id))); updateSavedCount(); renderGallery(); }
function exportAllNPCs() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([localStorage.getItem('dnd55_npcs') || '[]'], { type: 'application/json' })); a.download = 'meus-npcs-dnd55.json'; a.click(); }
function importAllNPCs(e) { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { const imp = JSON.parse(ev.target.result); if (Array.isArray(imp)) { localStorage.setItem('dnd55_npcs', JSON.stringify([...JSON.parse(localStorage.getItem('dnd55_npcs') || '[]'), ...imp])); updateSavedCount(); renderGallery(); } }; r.readAsText(f); }

initTheme();
updateSubclassOptions();
loadLocal2024Data();
renderTextSection('traits');
renderTextSection('bonus');
renderTextSection('reactions');
renderTextSection('legendary');
renderActions(true);
updateSavedCount();