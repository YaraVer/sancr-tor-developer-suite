onkeydown=e=>{if($('dlg').open||$('gdlg').open||$('tdlg').open||$('idlg').open)return;const ctrl=e.ctrlKey||e.metaKey,typing=['INPUT','SELECT'].includes(e.target.tagName);
 if(ctrl&&e.code=='KeyS'){e.preventDefault();game?saveGame():save()}
 else if(ctrl&&['KeyZ','KeyY'].includes(e.code)){e.preventDefault();const next=e.code=='KeyY'||e.shiftKey,a=next?tileRedo:undo,b=next?undo:tileRedo;if(a.length){b.push(JSON.stringify([layers,holes,game?.trans,game?.inter,game?.items]));dirty=true;const u=JSON.parse(a.pop());[layers,holes]=u;if(game&&u[2])[,,game.trans,game.inter,game.items]=u;cur=Math.min(cur,layers.length-1);sel=null;ui()}}
 else if(!typing&&!ctrl){if(e.code=='Delete'&&sel&&sel.kind!='npc'&&sel.kind!='start'){snap();const l=layers[cur];l.items.splice(l.items.indexOf(sel),1);sel=null;ui()}
  const t={KeyB:'brush',KeyE:'erase',KeyF:'fill',KeyI:'pick',KeyV:'select',KeyX:'cut',KeyR:'restore'}[e.code];if(t)setTool(t)}};
