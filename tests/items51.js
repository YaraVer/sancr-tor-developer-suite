{
const check=(x,msg)=>{if(!x)throw Error(msg)}
fresh();S.phase='world';S.talk=null;enter('charles_room')
const count=k=>S.inventory[k]||0, bread=count('bread'), honey=count('honey'), gold=S.resources.gold
check(WorldItems.render().includes('pick51'),'видимость')
handler('fieldGo:pick51');handler('fieldTake:pick51:first51:1')
check(count('v51')===1&&!WorldItems.render().includes('pick51')&&S.flags.pickedTest,'подбор')
handler('fieldGo:box51');handler('fieldTake:box51:fruit51:1')
check(S.flags.openedTest&&count('bread')===bread+1,'частичный разбор')
Store.write(1);const save=Store.read(1);check(save,'сохранение');fresh();Store.restore(save)
check(S.flags.openedTest&&!WorldItems.render().includes('pick51')&&count('bread')===bread+1,'восстановление')
S.talk=null;handler('fieldGo:box51');handler('fieldTake:box51:fruit51:2');handler('fieldTake:box51:fruit51:2');handler('fieldTake:box51:$gold:2')
check(count('bread')===bread+3&&S.resources.gold===gold+2,'защита от повтора')
const uid=S.pack.items.find(o=>o.id==='v51').uid
handler('fieldRead:'+uid);check(S.stock51.read.v51&&S.flags.readTest,'чтение')
handler('fieldCraft:'+uid);check(count('bread')===bread+1&&count('honey')===honey+1&&S.flags.craftTest,'рецепт')
Store.write(2);check(Store.read(2).state.stock51.read.v51,'сохранение прочитанного')
}
