const $=id=>document.getElementById(id), clone=o=>JSON.parse(JSON.stringify(o))
const img=key=>{const a=key.replace(/^assets\//,'');return A[D.studio?.images[a]]||A[a]}, art=id=>'characters/pixel/'+id+'.png'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const emit=(event,detail)=>bus.dispatchEvent(new CustomEvent(event,{detail})), bus=new EventTarget()
let S=null, study=null, panel='',armed='',timer,volume=0.28
const nameOf=id=>D.characters[id]?.name||({pyrok:'Пирокар',lars:'Ларс',zereks:'Зерекс',hirdmen:'Хирдмены',narrator:'Рассказчик'})[id]||id
function notice(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4200)}
const btn=(a,t,why='',cls='')=>`<button data-a="${esc(a)}" class="${cls}" ${why?'disabled data-tip="'+esc(why)+'"':''}>${t}</button>`
class GameState {
    constructor() { this.reset('play'); }
    reset(mode) {
      const initialInventory = {};
      D.items.items.forEach(item => initialInventory[item.id] = Number(item.initial || 0));
      this.mode = mode;
      this.rpg=Loadout.defaults();
      this.mapId = 'charles_room';
      this.activeCharacter = 'celestina';
      this.player = { x: 0, y: 0 };
      this.objective = 'Помогите Шарлю.';
      this.inventory = initialInventory;
      this.inventorySelection = 'healing_potion';
      this.flags = {
        tutorialStarted: false, charlesSpellHealed: false, potionTaken: false,
        charlesRecovered: false, prologue1Complete: false, prologue2Complete: false,
        prologue3Complete: false, introRead: false, katarinaJoined: false,
        pyrokarSpoken: false, beerStarted: false, raidRoute: false,
        herrickRoute: false, letterPending: false, letterReceived: false,
        kegsSwapped: false, patrolPassed: false, marketInfo: false,
        kegsInspected: false, coldCellarReady: false, repairSediment: false,
        repairSparkle: false, repairFlavour: false, beerRepaired: false,
        beerRaidComplete: false, beerHerrickComplete: false, beerTurnedIn: false,
        oldMenStarted: false, ancestorOffering: false, katarinaBlessing: false,
        chapter1Unlocked: false, campaignStarted: false, chapterComplete: false,
      };
      this.characters = {
        charles: { status: 'Тяжело ранен', canMove: false, healthLabel: 'Тяжёлые раны', role: D.characters.charles.role },
        celestina: { status: 'На ногах', canMove: true, healthLabel: 'Состояние устойчивое', role: D.characters.celestina.role },
        katarina: { status: 'В строю', canMove: false, healthLabel: 'Состояние устойчивое', role: D.characters.katarina.role },
        tan: { status: 'В строю', canMove: false, healthLabel: 'В строю', role: D.characters.tan.role },
        bronn: { status: 'В строю', canMove: false, healthLabel: 'В строю', role: D.characters.bronn.role },
        pyrokar: { status: 'В строю', canMove: false, healthLabel: 'В строю', role: D.characters.pyrokar.role },
        xand: { status: 'Истощён', canMove: false, healthLabel: 'Усталость', role: D.characters.xand.role },
      };
      this.party = ['celestina'];this.followers={};
      this.quests = {};
      this.resources = { faith: 3, unity: 3, frost: 0, gold: Number(D.items.startingEconomy.gold), ancestorReputation: null };
      this.story = { tags: { C: 0, G: 0, D: 0 }, flags: {}, losses: [] };
      this.episodeIndex = 0;
      this.currentEpisode = null;
      this.currentBattleId = null;
      this.currentTarget = null;
      this.dialogueId = null;
      this.tutorial = { id: 'healing', step: 0, visible: true };
      this.journal = [];
      this.seen = {}; this.done = []; this.player.dir=1; this.phase="intro"; this.positions={};this.log=[]; this.volume=volume; this.zoom=1;
      this.uiTab = 'status';
      this.sceneReturn = null;
      this.lastNotice = '';
      migrateState(this)
    }
    addJournal(text, kind = 'note') {
      this.journal.unshift({ text, kind });
      if (this.journal.length > 30) this.journal.length = 30;
    }
}
function fresh(mode="play"){S=new GameState();S.reset(mode);Bags.init();for(const id of Object.keys(rules.heroes)){Bags.add('suit_'+id);Object.assign(S.pack.items.at(-1),{owner:id,slot:'armor'})}Bags.count();return S}
