const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
assert.ok(!/canvas|getContext\(|fetch\(/i.test(html.replaceAll(/base64,[A-Za-z0-9+/=]+/g,'')))
const elements={},storage=new Map()
function element(){return {innerHTML:'',textContent:'',style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(){},querySelector(){return null},querySelectorAll(){return []},addEventListener(){},remove(){},scrollIntoView(){},animate(){},getBoundingClientRect(){return {left:0,top:0,width:1280,height:720}}}}
const context={legacy33:fs.readFileSync(__dirname+'/save33.json','utf8'),save32:fs.readFileSync(__dirname+'/save32.json','utf8'),fixtureText:fs.readFileSync(__dirname+'/gear.json','utf8'),assert,atob,Blob,URL,console,structuredClone,document:{...element(),documentElement:element(),body:element(),getElementById(id){return elements[id]??=element()},createElement:element},innerWidth:1366,innerHeight:768,addEventListener(){},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},EventTarget,CustomEvent,Audio:class{dataset={};play(){return Promise.resolve()}pause(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},storage}
context.window=context
vm.createContext(context)
const run=code=>vm.runInContext(code,context)
run(html.split('<script>')[1].split('</script>')[0])
for(const template of html.matchAll(/<template id="([^"]+)">([\s\S]*?)<\/template>/g))context.document.getElementById(template[1]).innerHTML=template[2]
run(html.split('<script id="rpg-ui-bridge">')[1].split('</script>')[0])
console.log('Boot' ,context.document.body.dataset,run('Object.keys(A).length'))
if(process.argv[2])run(fs.readFileSync(process.argv[2],'utf8'))
module.exports=run
