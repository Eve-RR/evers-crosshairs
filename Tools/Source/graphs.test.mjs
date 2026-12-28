import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {graph,clipboard,settingsGroup,rows,modName} from './build.mjs';
const file=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const defaults=Object.fromEntries(rows.map(([name,,,v])=>[name,v]));
const enabled=rows[0][0];
const pink=[1,0,1,1], green=[0,1,0,1];
test('Settings group includes 11 different stable IDs, correct defaults and row indices',()=>{
 const s=settingsGroup();assert.equal(s,file('01-Settings.txt'));
 assert.equal(rows.length,11); assert.equal(new Set(rows.map(r=>r[0])).size,11);
 assert.equal(defaults[enabled],false);
 for(const [i,[id,,t,v,l,h,step]] of rows.entries()){
  assert.equal(s.split('"'+id+'"').length,2);
  assert.match(s,new RegExp('RowIndex_[A-F0-9_]+='+i+'[,)]'));
  if(t==='Float')assert(v>=l&&v<=h&&step>0);
 }
 assert.equal(s.split('(').length,s.split(')').length);
});
for(const mode of ['Live','Preview','Flat','Host'])for(const auto of [true]){
 test(mode+' '+(auto?'automatic':'manual')+' clipboard has balanced reciprocal links and matches the generator',()=>{
  const g=graph(mode,auto), txt=clipboard(g), pins=g.flatMap(n=>n.pins);
  assert.equal(txt,file(mode==='Host'?'Preview/Host.txt':mode==='Flat'?'Preview/Flat.txt':mode+'/'+(auto?'Graph':'ManualBind')+'.txt'));
  assert.equal(new Set([...g,...pins].map(p=>p.id)).size,g.length+pins.length);
  assert.equal(g.length,txt.match(/^Begin Object /gm).length);
  assert.equal(g.length,txt.match(/^End Object/gm).length);
  assert.equal(pins.length,txt.match(/CustomProperties Pin /g).length);
  assert.doesNotMatch(txt,/SetWindowTitle|PrintString|SaveSettings|ApplySettings|EventTick|PrintToModLoader|Conv_DoubleToFloat|Conv_FloatToDouble|2x/);
  if(['Preview','Host','Flat'].includes(mode))assert.doesNotMatch(txt,/SBZGameUserSettings/);
  if(!mode.startsWith('Live'))assert.doesNotMatch(txt,/IsInputKeyDown/);
  if(!['Live','Preview'].includes(mode))assert.doesNotMatch(txt,/\/Game\//);
  for(const n of g.filter(n=>n.fn==='GetAllWidgetsOfClass'))assert.equal(n.p.TopLevelOnly.value,'false');
  if(mode==='Preview')assert(g.every(n=>!n.p.Duration||Number(n.p.Duration.value)<=1));
  if(mode==='Host')assert.match(txt,/DefaultValue="HitTestInvisible"/);
  else{
   assert.equal(g.filter(n=>n.binding).length,mode==='Live'?12:9);
   assert.equal(g.filter(n=>n.event).length,mode==='Live'?12:9);
   assert.equal(g.filter(n=>n.fn?.endsWith('SettingValue')).length,mode==='Live'?27:12);
   assert.equal(g.find(n=>n.fn==='GetCategoryNameFromModName').p.ModName.value,modName);
  }
  const references=new Set(txt.match(/K2Node_\w+_\d+ [A-F0-9]{32},/g));
  for(const p of pins){
    if(!p.out&&p.cat!=='exec')assert(p.links.length<=1);
    if(p.out&&p.cat==='exec')assert(p.links.length<=1);
    for(const other of p.links){
      assert.notEqual(!!p.out,!!other.out);assert(other.links.includes(p));
      assert.equal(p.cat,other.cat);assert(references.has(other.node.name+' '+other.id+','));
    }
  }
  const starts=g.filter(n=>n.override||n.p.execute&&!n.p.execute.links.length);
  assert.equal(starts.length,mode==='Host'?1:mode==='Live'?2:3);
  const seen=new Set();
  function visit(n){
   if(seen.has(n))return;
   seen.add(n);
   for(const p of n.pins)if((p.cat==='exec'&&p.out)||(p.cat!=='exec'&&!p.out))
     for(const link of p.links)visit(link.node);
  }
  starts.forEach(visit);assert.equal(seen.size,g.length);
 });
}
// Evaluate the graph's actual control and data wires with stand-ins for PDML and UE.
// No game process, asset files, player settings or engine are used by this harness.
function sandbox(mode) {
 const nodes=graph(mode);
 const saved={}, log=[], vars={ECDockSlot:null,ECOriginalPadding:null,ECActive:false,ECLast:'',ECFound:false,ECOpen:false,ECRow:0,ECReady:false,ECDragging:false,ECFloat:0,ECNextScan:0,ECInkIndex:0,ECInkTarget:''},slots={},ui={};
 const screen={Image_Left:'left',Image_Right:'right',Image_Top:'top',Image_Bottom:'bottom'};
 const controller={bShowMouseCursor:false,look:0,move:0};
 const itemList=[],buttons=new Map(),visual={...screen};
 const previewHost={};
 const nav={SettingsCategoryName:'Settings_EversCrosshairs_Category',Text_ButtonDisplayText:'tab'};
 const other={SettingsCategoryName:'Settings_Other_Category',Text_ButtonDisplayText:'other'};
 const picker={Slider_HUE:'hue',Slider_ALPHA:'alpha',SettingName:'CrosshairsBarColor',ColorSettingWidget:'field',visible:true};
 const spacing={Padding:[0,0,0,0]},inner={parent:'column',slot:spacing};
 const page={Overlay_SettingPreview:'column',SettingsCategoryName:'other',visible:false,ScaleBox_ColorPreview:{visible:false,parent:inner},WBP_PDML_ColorPreview:picker},hud={Widget_CrosshairVisuals:visual},panel={ECReadout:'readout',ECPanel:'canvas',ECShield:'shield',ECPlate:'plate',ECClose:'close'};
 const context={dpi:1,viewport:[1920,1080],positions:[],spacing,bounds:{column:[983,312,836,596],hue:[1350,440,332,28],alpha:[1350,672,332,28]},held:'',left:77,right:115,barWidth:8,key:'',time:0,hasHUD:true,hasPage:true,visible:false,menu:true,controller:true};
 const writes=[],draw=[],scheduled=new Map();
 const row=(key,name,clr)=>({Text_SettingName:'caption'+key,Image_Color:'color'+key,Button_Paste:'paste'+key,ETB_Hex:'hex'+key,CurrentColor:clr,initial:name});
 const colorRows=[row(0,'Bar color',[.04,1,.52,1]),row(1,'DOT COLOR',[.123,.456,.789,1]),row(2,'Bar color',[1,1,1,1]),row(3,'Chat color',[1,1,1,1])];
 const groups=[{parent:{parent:'foreignCanvas'},Button_Group:'otherHeader',Image_arrow:'otherArrow',VerticalBox_Settings:{key:'otherBody',items:[colorRows[2]]}},{parent:{parent:'settingsCanvas'},Button_Group:'ownHeader',Image_arrow:'ownArrow',VerticalBox_Settings:{key:'ownBody',items:[colorRows[0],colorRows[1],colorRows[3]]}}];
 Object.assign(context,{colorRows,groups});

 const state={...structuredClone(defaults),bUseReticle:false,CrosshairsDotColor:[1,0.5,0,1],MinCrosshairScale:3,MaxCrosshairScale:39};
 const original=structuredClone(state);
 const results=new Map();
 const keyOf=s=>s==='ReticleEnabled'?'bUseReticle':s==='CrosshairsShowAccuracy'?'bCrosshairsShowAccuracy':s;
 const parse=x=>x==='true'?true:x==='false'?false:x?.startsWith?.('(')?[...x.matchAll(/=([+-]?[0-9.]+)/g)].map(r=>Number(r[1])):x;
 function get(pin) {
  const raw=readPin(pin);
  return pin.cat==='real'&&pin.sub==='float'?Math.fround(raw):raw;
 }
 function readPin(pin){
  const a=pin.links[0];
  if(!a)return pin.cat==='real'||pin.cat==='int'?Number(pin.value):parse(pin.value);
  const n=a.node, fn=n.fn, v=k=>get(n.p[k]);
  if(n.kind==='Self')return ui;
  if(n.kind==='VariableGet'&&n.ext)return v('self')[n.variable];
  if(n.kind==='VariableGet')return n.variable in vars?vars[n.variable]:n.variable;
  if(!n.pure){assert(results.has(n),'Unexecuted '+fn);return results.get(n)[a.name]}
  if(fn==='GetSBZGameUserSettings')return state;
  if(fn==='IsReticleEnabled')return state.bUseReticle;
  if(fn.startsWith('GetCrosshairs'))return state[keyOf(fn.slice(3))];
  if(fn==='IsInMenu')return context.menu;
  if(fn==='IsValid')return !!v('Object');
  if(fn==='GetPlayerController')return context.controller?controller:null;
  if(fn==='GetRealTimeSeconds')return context.time;
  if(fn==='GetText')return slots[v('self')]?.SetText||colorRows.find(r=>r.Text_SettingName===v('self'))?.initial||'EversCrosshairs';
  if(fn==='Contains')return v('SearchIn').toLowerCase().includes(v('Substring').toLowerCase());
  if(fn==='HasChild')return v('self').items.includes(v('Content'));
  if(fn==='Conv_TextToString')return v('InText');
  if(fn==='SlotAsHorizontalBoxSlot')return v('Widget');
  if(fn==='SlotAsOverlaySlot')return v('Widget').slot;
  if(fn==='GetParent')return v('self')==='column'?'settingsCanvas':v('self').parent;
  if(fn==='EqualEqual_ObjectObject')return v('A')===v('B');
  if(fn==='GetValue')return slots[v('self')]?.SetValue||0;
  if(fn==='HasMouseCapture')return context.held===v('self');
  if(fn==='GetViewportSize')return context.viewport;
  if(fn==='FMin')return Math.min(v('A'),v('B'));
  if(fn==='GetViewportScale')return context.dpi;
  if(fn==='GetCachedGeometry')return v('self');
  if(fn==='GetLocalSize')return context.bounds[v('Geometry')]?.slice(2)||[context.barWidth,2];
  if(fn==='LocalToViewport'&&context.bounds[v('Geometry')])return v('LocalCoordinate').map((num,i)=>num+context.bounds[v('Geometry')][i]);
  if(fn==='LocalToViewport')return [(v('Geometry')==='left'?context.left:context.right)+v('LocalCoordinate')[0],0];
  if(fn==='BreakVector2D')return v('InVec')[a.name==='X'?0:1];
  if(fn==='Greater_DoubleDouble')return v('A')>v('B');
  if(fn==='Subtract_DoubleDouble')return v('A')-v('B');
  if(fn==='Divide_DoubleDouble')return v('A')/v('B');
  if(fn==='FMax')return Math.max(v('A'),v('B'));
  if(fn==='GetGameTimeInSeconds')return context.time;
  if(fn==='IsInputKeyDown')return context.key===v('Key');
  if(fn==='IsRendered'&&v('self')?.items)return ['Visible','SelfHitTestInvisible'].includes(slots[v('self').key]?.SetVisibility);
  if(fn==='IsRendered')return v('self')?.visible??(typeof v('self')==='string' && /^(hex|paste)/.test(v('self'))?slots[v('self')]?.SetVisibility!=='Collapsed':context.hasHUD);
  if(fn==='Less_DoubleDouble')return v('A')<v('B');
  if(fn==='Conv_DoubleToString')return String(v('InDouble'));
  if(fn==='Concat_StrStr')return v('A')+v('B');
  if(fn==='Percent_IntInt')return v('A')%v('B');
  if(fn==='Add_IntInt')return v('A')+v('B');
  if(fn==='GridSnap_Float')return Math.round(v('Location')/v('GridSize'))*v('GridSize');
  if(fn.startsWith('EqualEqual_'))return JSON.stringify(v('A'))===JSON.stringify(v('B'));
  if(fn==='Conv_NameToString')return v('InName');
  if(fn==='MakeLiteralName')return v('Value');
  if(fn==='SelectInt'||fn==='SelectFloat'||fn==='SelectColor'||fn==='SelectString')return v('bPickA')?v('A'):v('B');
  if(fn==='BreakColor')return v('InColor')['RGBA'.indexOf(a.name)];
  if(fn==='MakeColor')return [...'RGBA'].map(v);
  if(fn==='FClamp')return Math.min(v('max'),Math.max(v('min'),v('Value')));
  if(fn==='Conv_DoubleToFloat')return Math.fround(v('InDouble'));
  if(fn==='Conv_FloatToDouble')return v('InFloat');
  if(fn==='NearlyEqual_FloatFloat')return Math.abs(v('A')-v('B'))<v('ErrorTolerance');
  if(fn==='Not_PreBool')return !v('A');
  if(fn==='BooleanOR')return v('A')||v('B');
  if(fn==='BooleanAND')return v('A')&&v('B');
  if(fn.startsWith('NotEqual_'))return JSON.stringify(v('A'))!==JSON.stringify(v('B'));
  if(fn.startsWith('BuildString_'))return v('AppendTo')+'|'+v(fn.replace('BuildString_','In'));
  if(fn==='EqualEqual_StrStr')return v('A')===v('B');
  if(fn==='Multiply_DoubleDouble')return v('A')*v('B');
  if(fn==='Add_DoubleDouble')return v('A')+v('B');
  if(fn==='MakeVector2D')return [v('X'),v('Y')];
  if(fn==='Conv_StringToText')return v('InString');
  if(fn==='SlotAsCanvasSlot')return v('Widget');
  throw Error(fn+' '+a.name);
 }
 function execute(n) {
  let count=0;
  while(n){
   assert(++count<600);
   const f=n.fn,v=k=>get(n.p[k]);
   let then=n.p.then;
   if(n.kind==='IfThenElse')then=v('Condition')?then:n.p.else;
   else if(n.kind==='ExecutionSequence'){execute(n.p.then_0.links[0]?.node);then=n.p.then_1}
   else if(n.kind==='MacroInstance'){
     for(const item of v('Array')){
       results.set(n,{'Array Element':item}); execute(n.p.LoopBody.links[0]?.node);
     }
     then=n.p.Completed;
   }
   else if(n.kind==='VariableSet'&&n.ext)v('self')[n.variable]=v(n.variable);
   else if(n.kind==='VariableSet')vars[n.variable]=n.p[n.variable].cat==='object'?v(n.variable):structuredClone(v(n.variable));
   else if(n.binding==='click')buttons.set(v('self'),n.p.Delegate.links[0].node);
   else if(n.override||n.event||n.binding){}
   else if(f==='Delay'||f==='RetriggerableDelay'){
     if(f==='RetriggerableDelay'||!scheduled.has(n))scheduled.set(n,context.time+v('Duration'));
     return;
   }
   else if(f==='GetAllWidgetsOfClass'){
     const cls=n.p.WidgetClass.defaultObj;
     const found=cls.includes('WBP_PDML_SettingsGroup')?groups:cls.includes('WBP_PDML_ColorSetting')?colorRows:cls.includes('NavBarButton')?[nav,other]:n.p.WidgetClass.defaultObj.startsWith('/Game/')?(context.hasHUD?[hud]:[]):(context.hasPage?[page]:[]);
     results.set(n,{FoundWidgets:found});
   }
   else if(n.kind==='CreateWidget'){
     let obj=panel;
     if(n.p.Class.defaultObj.includes('WBP_EversPreview'))obj=previewHost;
     if(n.p.Class.defaultObj.includes('CrosshairVisuals'))obj=screen;
     if(n.p.Class.defaultObj.includes('EversRow')){
       const i=itemList.length;
       obj={ECSlider:'slider'+i,ECLabel:'label'+i,ECValue:'value'+i,ECMore:'plus'+i,ECLess:'minus'+i};
       itemList.push(obj)
     }
     results.set(n,{ReturnValue:obj});
   }
   else if(f==='AddChildToCanvas')results.set(n,{ReturnValue:'item'+itemList.length});
   else if(f==='SetIgnoreLookInput')controller.look+=v('bNewLookInput')?1:-1;
   else if(f==='SetIgnoreMoveInput')controller.move+=v('bNewMoveInput')?1:-1;
   else if(f?.startsWith('SetInputMode'))controller.input=f;
   else if(f==='SetFocusToGameViewport')controller.focus=true;
   else if(f==='GetModLoaderManager')results.set(n,{ModLoaderManagerInstance:{}});
   else if(f==='GetCategoryNameFromModName')results.set(n,{CategoryName:'Settings_'+v('ModName')+'_Category'});
   else if(f?.endsWith('SettingValue')){
    assert.equal(v('ConfigName'),'Settings_EversCrosshairs_Category');
    const id=v('UniqueName');assert(id in defaults||id==='ECPreviewSpreadGap');
    if(f.startsWith('Set')){saved[id]=v('Value');writes.push(id)}
    else results.set(n,{Successful:id in saved,Value:saved[id]??false});
   }else if(f==='GetCrosshairSettings')results.set(n,{ReturnValue:structuredClone(state)});
   else if(f==='SetCrosshairSettings'){Object.assign(state,structuredClone(v('CrosshairSettings')));log.push(f)}
   else if(f?.startsWith('Set')&&n.owner.includes('SBZGameUserSettings')){
     const input=n.pins.find(p=>!p.out&&p.cat!=='exec'&&p.name!=='self');
     state[keyOf(f.slice(3))]=get(input);log.push(f);
   }else if(f==='SetColor'){assert.equal(v('self'),picker);saved[picker.SettingName]=v('InColor');writes.push(picker.SettingName)}
   else if(f==='Initialize'){picker.updates=(picker.updates||0)+1}
   else if(n.owner?.startsWith('/Game/')||n.owner?.startsWith('/Script/UMG.')){
     const k=v('self');
     if(k===ui){
       if(f==='SetRenderOpacity'){log.push([f,v('InOpacity')]);context.visible=v('InOpacity')===1}
       else if(f==='SetPositionInViewport'){context.position=v('position');context.positions.push(context.position)}
       else if(f==='SetVisibility')context.mode=v('InVisibility');
       else throw Error(f);
     }
     else if(f==='SetPadding'&&n.owner==='/Script/UMG.OverlaySlot')k.Padding=structuredClone(v('InPadding'));
     else if(typeof k==='string'&&/^hex[01]$/.test(k)){
       assert.equal(f,'SetVisibility','Do not reset entered text, focus or the commit handler');
       const cell=(slots[k]??={updates:0});cell.SetVisibility=v('InVisibility');cell.updates++;
     }
     else if(k?.items&&f==='SetVisibility')(slots[k.key]??={}).SetVisibility=v('InVisibility');
     else if(k===visual||k===screen){
       const args=n.pins.filter(p=>!p.out&&p.cat!=='exec'&&p.name!=='self').map(get);
       draw.push([f,...args]);
     }
     else if(k===panel||k===previewHost){if(f==='SetRenderOpacity')k.opacity=v('InOpacity');if(f==='RemoveFromParent')k.removed=true;if(f==='SetVisibility')k.mode=v('InVisibility');if(f==='AddToViewport')k.z=v('ZOrder');if(f==='SetDesiredSizeInViewport')k.size=v('Size')}
     else (slots[k]??={})[f]=get(n.pins.find(p=>!p.out&&p.cat!=='exec'&&p.name!=='self'));
   }else throw Error(f||n.kind);
   n=then.links[0]?.node;
  }
 }
 const tick=nodes.find(n=>n.override?.includes('"Tick"'));
 let timeOfTick=.016;
 function advance(seconds){
   const end=context.time+seconds;
   for(let i=0;i<2000;i++){
     const first=[...scheduled].sort((a,b)=>a[1]-b[1])[0];
     if(tick&&timeOfTick<=end&&(!first||timeOfTick<=first[1])){
       context.time=timeOfTick;timeOfTick+=.04;execute(tick);continue;
     }
     if(!first||first[1]>end){context.time=end;return}
     const [delay,time]=first;context.time=time;scheduled.delete(delay);
     execute(delay.p.then.links[0]?.node);
   }
   throw Error('Unbounded latent loop');
 }
 function run(start='START',seconds=start==='START'?1.1:0.16){
   const entry=nodes.find(n=>n.override?.includes(start==='START'?'Construct':start))||nodes.find(n=>start==='event'?n.event==='ECSettingsChanged':n.comment.startsWith(start));assert(entry);
   execute(entry);advance(seconds);
 }
 function press(key,seconds=0.11){context.key=key;advance(seconds);context.key='';advance(0.09)}
 function click(id){
   assert(buttons.has(id),'Unbound '+id);
   if(slots[id]?.SetIsEnabled===false||(tick?context.mode!=='SelfHitTestInvisible':panel.mode!=='Visible'))return;
   execute(buttons.get(id));advance(.17)
 }
 function slide(id,value,hold=false){
   const key='slider'+id;
   if(slots[key]?.SetIsEnabled===false||panel.mode!=='Visible')return;
   context.held=hold?key:'';
   slots[key].SetValue=value;advance(.16);
 }
 return {run,slide,previewHost,nav,picker,advance,press,click,controller,buttons,itemList,state,saved,log,vars,original,slots,page,context,draw,panel,writes};
}
test('Missing opt-in and disabled profiles leave the game alone',()=>{
 const a=sandbox('Live');a.run();a.saved[enabled]=false;a.run('event');
 assert.deepEqual(a.log,[]);assert.deepEqual(a.state,a.original);
});
test('Opted-in partial save, subsequent change, no-op notifications, disable and re-enable',()=>{
 const a=sandbox('Live');Object.assign(a.saved,{[enabled]:true,CrosshairsBarColor:green,ECBarOpacity:0.5});
 a.run();assert.deepEqual(a.state.CrosshairsBarColor,[0,1,0,0.5]);assert.equal(a.state.bUseReticle,true);
 a.log.length=0;a.run('event');assert.deepEqual(a.log,[]);
 a.saved.CrosshairsDotSize=6;a.run('event');assert.deepEqual(a.log,['SetCrosshairsDotSize']);
 a.saved[enabled]=false;a.run('event');assert.deepEqual(a.state,a.original);assert(!a.vars.ECActive);
 a.state.CrosshairsBarLength=12;a.saved[enabled]=true;a.run('event');a.run('END');assert.equal(a.state.CrosshairsBarLength,12);
});
test('Eight native controls, constrained values, separate opacity and EndPlay restoration',()=>{
 const a=sandbox('Live');Object.assign(a.saved,defaults,{[enabled]:true,CrosshairsBarWidth:50,CrosshairsBarLength:7,
   CrosshairsCenterGap:1,CrosshairsDotSize:-3,CrosshairsBarColor:green,CrosshairsDotColor:pink,ECDotOpacity:0.25,bCrosshairsShowAccuracy:true});
 a.run();assert.equal(a.log.length,8);assert.equal(a.state.CrosshairsBarWidth,12);assert.equal(a.state.CrosshairsDotSize,0);
 assert.deepEqual(a.state.CrosshairsDotColor,[1,0,1,0.25]);assert.equal(a.state.MinCrosshairScale,3);
 a.run('END');assert.deepEqual(a.state,a.original);a.log.length=0;a.run('END');assert.deepEqual(a.log,[]);
});
function preview(mode='Preview',overrides={},dpi=1){
 const a=sandbox(mode);a.context.dpi=dpi;
 Object.assign(a.saved,{[enabled]:true,...overrides});
 a.page.SettingsCategoryName='Settings_EversCrosshairs_Category';a.page.visible=true;a.run();return a;
}
test('PDML entry, idle, category change, late notification and reopening',()=>{
 const a=preview();
 assert(a.context.visible);assert.equal(a.slots.ECCaption.SetText,'FIXED GAP');
 a.advance(60);assert.deepEqual(a.log,[['SetRenderOpacity',1]]);
 a.page.SettingsCategoryName='Other';a.advance(.28);assert(!a.context.visible);
 a.run('event');assert(!a.context.visible);
 a.page.SettingsCategoryName="Ever's Crosshairs";a.advance(.32);assert(a.context.visible);
 a.page.visible=false;a.advance(.3);assert(!a.context.visible);
 a.page.visible=true;a.page.SettingsCategoryName='EversCrosshairs';a.advance(.32);assert(a.context.visible);
 a.context.hasPage=false;a.advance(.3);assert(!a.context.visible);
 assert.deepEqual(a.state,a.original);assert.deepEqual(a.writes,[]);
});
test('Native visual gets raw bar and dot sizes, opacity and the fixed gap at three DPI scales',()=>{
 for(const dpi of [1,1.5,2]){
   const a=preview('Preview',{CrosshairsDotColor:pink,ECBarOpacity:.5,ECDotOpacity:.25},dpi);
   assert(a.draw.some(([fn,l,w])=>fn==='SetBarSize'&&l===8&&w===2));
   assert(a.draw.some(([fn,d])=>fn==='SetDotSize'&&d===2));
   assert.deepEqual(a.draw.find(d=>d[0]==='SetCrosshairColour'),['SetCrosshairColour',[1,1,1,.5],[1,0,1,.25]]);
   const r=4+4/dpi;
   for(const [name,vec]of Object.entries({left:[-r,0],right:[r,0],top:[0,-r],bottom:[0,r]}))assert.deepEqual(a.slots[name].SetRenderTranslation,vec);
   a.saved.CrosshairsBarLength=24;a.saved.CrosshairsDotSize=10;a.run('event');
   assert.deepEqual(a.slots.right.SetRenderTranslation,[4+12/dpi,0]);
   assert.deepEqual(a.draw.filter(x=>x[0]==='SetDotSize').at(-1),['SetDotSize',10]);
 }
});
test('Spread can read a legacy reference and respects the separate fixed-gap setting',()=>{
 const a=preview('Preview',{bCrosshairsShowAccuracy:true});
 assert.match(a.slots.ECCaption.SetText,/EXAMPLE/);assert.deepEqual(a.slots.right.SetRenderTranslation,[6,0]);
 a.saved.ECPreviewSpreadGap=15;a.run('event');assert.match(a.slots.ECCaption.SetText,/REFERENCE/);
 a.saved.CrosshairsCenterGap=22;a.run('event');assert.deepEqual(a.slots.right.SetRenderTranslation,[19,0]);
 a.saved.bCrosshairsShowAccuracy=false;a.run('event');assert.deepEqual(a.slots.right.SetRenderTranslation,[26,0]);
 a.saved.bUseReticle=false;a.run('event');assert.deepEqual(a.draw.filter(x=>x[0]==='SetCrosshairColour').at(-1).slice(1),[[0,0,0,0],[0,0,0,0]]);
});
test('Flat fallback reproduces physical dimensions and the engine minimum at 2x DPI',()=>{
 const a=preview('Flat',{CrosshairsDotSize:0},2);
 assert.deepEqual(a.slots.ECLeft.SetSize,[4,1]);assert.deepEqual(a.slots.ECTop.SetSize,[1,4]);
 assert.deepEqual(a.slots.ECDot.SetSize,[.5,.5]);assert.deepEqual(a.slots.ECRight.SetPosition,[6,-2]);
});
test('Panel registers 11 buttons and six sliders and releases movement, focus and cursor on both close paths and EndPlay',()=>{
 const a=sandbox('Live');a.run();assert.equal(a.panel.mode,'Collapsed');assert.equal(a.buttons.size,11);
 assert.equal(a.itemList.length,11);assert.equal(a.slots.label4.SetText,'Bar length');
 a.press('F7',.5);assert.equal(a.panel.mode,'Visible');assert(a.controller.bShowMouseCursor);
 assert.equal(a.controller.look,1);assert.equal(a.controller.move,1);assert.equal(a.controller.input,'SetInputMode_GameAndUIEx');
 a.click('close');assert.equal(a.panel.mode,'Collapsed');
 assert.equal(a.controller.look,0);assert.equal(a.controller.move,0);assert(!a.controller.bShowMouseCursor);assert.equal(a.controller.input,'SetInputMode_GameOnly');
 a.press('F7');a.press('F7');assert(!a.vars.ECOpen);assert.equal(a.controller.look,0);assert.deepEqual(a.writes,[]);
 a.press('F7');a.run('END');assert(a.panel.removed);assert(!a.controller.bShowMouseCursor);assert.equal(a.controller.move,0);
});
test('F7 leaves an existing mouse cursor alone',()=>{
 const a=sandbox('Live');a.run();a.controller.bShowMouseCursor=true;a.press('F7');
 assert(!a.vars.ECOpen);a.run('END');assert(a.controller.bShowMouseCursor);assert.equal(a.controller.look,0);
});
test('Every mouse row edits its own existing PDML key. Numeric bounds and colors round-trip.',()=>{
 const a=sandbox('Live');a.run();a.press('F7');
 for(const [i,[id,,type,,lo,hi]] of rows.entries()){
   if(type==='Float'){a.slide(i,lo);assert.equal(a.saved[id],lo);a.slide(i,hi);assert.equal(a.saved[id],hi);continue}
   const count=a.writes.length;a.click('plus'+i);
   assert.equal(a.writes.length,count+1);assert.equal(a.writes.at(-1),id);

   if(type==='Color'){assert.deepEqual(a.saved[id],[0,.65,1,1]);a.click('minus'+i);assert.deepEqual(a.saved[id],defaults[id])}
 }
});
test('Capture is absent, Close spans the row, and spread still locks only the center gap',()=>{
 const a=sandbox('Live');a.saved[enabled]=true;a.run();a.press('F7');
 assert.equal(a.buttons.has('sample'),false);
 for(const f of ['Live/Graph.txt','Live/Panel.txt'])assert.doesNotMatch(file(f),/ECSample|ECMeasureSpread|ECPreviewSpreadGap|Capture spread/i);
 assert.deepEqual(a.slots.close.SetSize,[390,44]);assert.deepEqual(a.slots.close.SetPosition,[48,243]);
 a.click('plus10');assert.equal(a.slots.value6.SetText,'Auto');
 const original=structuredClone(a.state);a.slide(6,4.5);
 assert.deepEqual(a.writes,['bCrosshairsShowAccuracy']);assert.deepEqual(a.state,original);
 a.click('minus10');a.slide(6,4.5);assert.equal(a.saved.CrosshairsCenterGap,4.5);
 assert(a.draw.some(x=>x[0]==='UpdateScale'&&x[1]===4.5));
});
test('Every F7 control starts and ends at the same position with values in the last column',()=>{
 const a=sandbox('Live');a.run();a.press('F7');
 assert.deepEqual([...file('Live/Row.txt').matchAll(/Name="(EC\w+)"/g)].map(m=>m[1]),['ECLabel','ECLess','ECSlider','ECMore','ECValue']);
 for(const [i,[,,kind]] of rows.entries()){
   const s=k=>a.slots[k+i],num=kind==='Float';
   assert.deepEqual(a.slots['item'+(i+1)].SetPosition,[48,-224+41*i]);
   assert.deepEqual(a.slots['item'+(i+1)].SetSize,[390,36]);
   const list=(num?['label','slider','value']:['label','minus','plus','value']).map(s);
   const weight=list.reduce((t,r)=>t+r.SetSize[0],0),space=390-list.reduce((t,r)=>t+r.SetPadding[0]+r.SetPadding[2],0);
   let x=0;const columns=list.map(r=>{x+=r.SetPadding[0];const left=x;x+=space*r.SetSize[0]/weight;const end=x;x+=r.SetPadding[2];return [left,end]});
   assert.deepEqual(columns,num?[[0,160],[160,312],[312,390]]:[[0,160],[160,232],[240,312],[312,390]]);
   assert.equal(s('slider').SetVisibility,num?'Visible':'Collapsed');
   assert.equal(s('value').SetVerticalAlignment,'VAlign_Center');
 }
});
test('Geometry, alpha, delayed HUD and EndPlay apply the selected profile and restore the snapshot',()=>{
 const a=sandbox('Live');a.context.hasHUD=false;a.saved[enabled]=true;a.run();assert.deepEqual(a.draw,[]);
 a.context.hasHUD=true;a.advance(1.2);assert.deepEqual(a.draw.slice(0,2),[['SetBarSize',8,2],['SetDotSize',2]]);
 a.press('F7');a.slide(4,8.5);a.slide(9,2.5);a.slide(3,.95);
 assert.equal(a.state.CrosshairsBarLength,8.5);assert.equal(a.state.CrosshairsDotSize,2.5);
 assert.equal(a.state.CrosshairsBarColor[3],Math.fround(.95));assert(a.draw.some(v=>v[0]==='SetDotSize'&&v[1]===2.5));
 a.click('minus0');a.advance(.5);assert.deepEqual(a.state,a.original);assert(a.draw.some(v=>v[0]==='UpdateSettings'));
});
test('Host waits for both menu and controller, then adds the preview without intercepting clicks',()=>{
 const a=sandbox('Host');a.context.menu=false;a.run();a.advance(3);assert.equal(a.previewHost.z,undefined);
 a.context.controller=false;a.context.menu=true;a.advance(2);assert.equal(a.previewHost.z,undefined);
 a.context.controller=true;a.advance(1);assert.equal(a.previewHost.z,5000);assert.equal(a.previewHost.opacity,Math.fround(.0001));
 assert.equal(a.previewHost.mode,'HitTestInvisible');
});
test('Heist creates a separate preview without opening F7 and removes it on EndPlay',()=>{
 const a=sandbox('Live');a.context.menu=false;a.run();
 assert.equal(a.previewHost.z,5000);assert.deepEqual(a.previewHost.size,[304,164]);
 assert.equal(a.panel.mode,'Collapsed');a.run('END');assert(a.previewHost.removed);
});
test('Fast entry and paused main screen use the real-time widget event and no gameplay timers for repaint',()=>{
 const a=sandbox('Preview');a.context.menu=false;a.run();a.page.visible=true;a.advance(.2);
 assert.equal(a.slots.tab.SetText,"Ever's Crosshairs");assert.equal(a.slots.other,undefined);
 assert(!a.context.visible);a.page.SettingsCategoryName='EversCrosshairs';a.advance(.2);assert(a.context.visible);
 a.saved.CrosshairsBarLength=22;a.run('event',0);assert.deepEqual(a.slots.right.SetRenderTranslation,[15,0]);
 a.page.visible=false;a.advance(.2);assert(!a.context.visible);assert.equal(a.context.mode,'HitTestInvisible');
});
test('The right-column card stays pinned when Hue is hidden, a new row gains focus or the picker changes size',()=>{
 for(const [w,h,dpi,x,y,width] of [[1920,1080,1,983,312,836],[2560,1440,1.333,982,312,836],[1280,720,1,685,225,550],[3840,2160,2,983,312,836],[3440,1440,1.25,1383,312,836]]){
   for(const menu of [true,false]){
    const a=sandbox('Preview');const c=a.context;
    Object.assign(c,{viewport:[w,h],dpi,menu});c.bounds.column=[x,y,width,596];
    const pad=[2,4,6,8];c.spacing.Padding=pad;
    a.page.visible=true;a.page.SettingsCategoryName='EversCrosshairs';a.run();
    assert(c.visible);const initial=[x+width/2-152,y+4];assert.deepEqual(c.position,initial);
    assert.deepEqual(c.spacing.Padding,[0,184,0,0]);assert(initial[1]+164<=y+c.spacing.Padding[1]-16);
    for(let j=0;j<8;j++){
     a.page.ScaleBox_ColorPreview.visible=j%2===0;
     a.picker.SettingName=j%4===0?'CrosshairsBarColor':'CrosshairsDotColor';
     c.bounds.hue=[x,y+j*8,320,30];c.bounds.alpha=[x,y+240,320,30];
     c.bounds.column=[x+10,y+j*3,width,596];a.advance(.35);
     assert.deepEqual(c.position,initial);assert(c.visible);
    }
    a.run('event');assert.equal(c.positions.length,1);
    a.page.SettingsCategoryName='OtherMod';a.advance(.25);
    assert.deepEqual(c.spacing.Padding,pad);assert(!c.visible);assert(!a.vars.ECDockSlot);
    c.bounds.column=[x+8,y+5,width,596];a.page.SettingsCategoryName='EversCrosshairs';a.advance(.3);
    assert.deepEqual(c.position,[initial[0]+8,initial[1]+5]);assert(c.visible);
    a.run('Destruct',0);assert.deepEqual(c.spacing.Padding,pad);assert(!a.vars.ECDockSlot);
   }
 }
});
test('No corner flash on a late first layout, and a replacement panel restores the old spacing',()=>{
 const a=sandbox('Preview');a.page.SettingsCategoryName='EversCrosshairs';a.page.visible=true;
 a.context.bounds.column=[0,0,0,0];a.run();assert(!a.context.visible);assert(!a.context.positions.length);
 a.context.bounds.column=[983,312,836,596];a.advance(.25);assert(a.context.visible);
 const newer={Padding:[5,0,0,0]};a.page.ScaleBox_ColorPreview.parent.slot=newer;a.advance(.25);
 assert.deepEqual(a.context.spacing.Padding,[0,0,0,0]);assert.deepEqual(newer.Padding,[0,184,0,0]);
 a.context.hasPage=false;a.advance(.25);assert.deepEqual(newer.Padding,[5,0,0,0]);
});
test('Unrecognized PDML layouts keep a fixed fallback and leave foreign padding untouched',()=>{
 const a=sandbox('Preview');a.page.SettingsCategoryName='EversCrosshairs';a.page.visible=true;
 a.page.ScaleBox_ColorPreview.parent.parent='foreign';a.run();
 assert(a.context.visible);assert.deepEqual(a.context.spacing.Padding,[0,0,0,0]);
 const before=a.context.position;a.page.ScaleBox_ColorPreview.visible=true;a.advance(.4);
 assert.deepEqual(a.context.position,before);assert.deepEqual(a.context.spacing.Padding,[0,0,0,0]);
});
test('Eight swatches target only the focused row of our current page and do not edit other page colors',()=>{
 const a=preview();assert.equal(a.buttons.size,8);a.click('ECChip3');assert.deepEqual(a.writes,[]);
 a.page.ScaleBox_ColorPreview.visible=true;a.advance(.21);
 assert.equal(a.context.mode,'SelfHitTestInvisible');assert.match(a.slots.ECCaption.SetText,/BAR COLOR/);
 a.click('ECChip3');assert.deepEqual(a.saved.CrosshairsBarColor,[.04,1,.52,1]);
 a.picker.SettingName='CrosshairsDotColor';a.advance(.21);a.click('ECChip5');assert.deepEqual(a.saved.CrosshairsDotColor,[1,.49,.035,1]);
 assert.equal(a.picker.updates,2);a.page.SettingsCategoryName='Other';a.click('ECChip4');assert.equal(a.writes.length,2);
 a.page.SettingsCategoryName="Ever's Crosshairs";a.picker.SettingName='AnotherColor';a.advance(.2);a.click('ECChip6');assert.equal(a.writes.length,2);
});
test('Moving slider updates HUD, snaps to half units and saves once after release',()=>{
 const a=sandbox('Live');a.saved[enabled]=true;a.run();a.press('F7');
 a.slide(4,12.16,true);assert.equal(a.state.CrosshairsBarLength,12);assert.equal(a.slots.value4.SetText,'12');
 a.slide(4,18.27,true);assert.equal(a.state.CrosshairsBarLength,18.5);assert.deepEqual(a.writes,[]);
 a.slide(4,18.27,false);assert.equal(a.saved.CrosshairsBarLength,18.5);a.advance(2);
 assert.deepEqual(a.writes,['CrosshairsBarLength']);assert.equal(a.slots.slider4.SetValue,18.5);
 a.slide(3,.62,true);assert.equal(a.state.CrosshairsBarColor[3],Math.fround(.6));
 a.slide(3,.62,false);assert.equal(a.writes.length,2);assert.equal(a.slots.slider3.SetValue,Math.fround(.6));
});
test('Canceling an active drag restores the last committed geometry',()=>{
 const a=sandbox('Live');a.saved[enabled]=true;a.run();a.press('F7');
 a.slide(9,10,true);assert.equal(a.state.CrosshairsDotSize,10);a.press('F7');
 assert.equal(a.state.CrosshairsDotSize,2);assert.deepEqual(a.writes,[]);assert(!a.vars.ECDragging);
});

test('Opening F7 and clicking unrelated buttons preserves older between-step values',()=>{
 const a=sandbox('Live');a.saved[enabled]=true;
 a.saved.CrosshairsBarLength=8.17;a.saved.ECBarOpacity=.6732;a.saved.CrosshairsDotSize=2.08;
 a.run();a.press('F7');a.advance(2);assert.deepEqual(a.writes,[]);
 a.click('plus7');a.advance(1);a.press('F7');assert.deepEqual(a.writes,['CrosshairsDotColor']);
 assert.equal(a.saved.CrosshairsBarLength,8.17);assert.equal(a.saved.ECBarOpacity,.6732);assert.equal(a.saved.CrosshairsDotSize,2.08);
});

test('Bar and dot keep the native hex field while hiding only the separate paste button',()=>{
 for(const mode of ['Preview','Flat']){
   const a=preview(mode);
   for(const k of [0,1]){
     assert.equal(a.slots['paste'+k].SetVisibility,'Collapsed');assert.equal(a.slots['hex'+k].SetVisibility,'Visible');
     assert.deepEqual(a.slots['color'+k].SetDesiredSizeOverride,[128,20]);
     assert.equal(a.slots['color'+k].SetVisibility,'HitTestInvisible');
   }
   assert.equal(a.slots.caption0.SetText,'Bar color    /    Green');
   assert.equal(a.slots.caption1.SetText,'Dot color    /    Custom');
   for(const k of [2,3])for(const control of ['paste','hex','caption','color'])assert.equal(a.slots[control+k],undefined);
   a.context.colorRows[1].CurrentColor=[1,.49,.035,1];a.advance(.21);
   assert.equal(a.slots.caption1.SetText,'Dot color    /    Orange');
   assert.deepEqual(a.writes,[]);assert.equal(a.context.positions.length,1);
   assert.doesNotMatch(clipboard(graph(mode)),/MemberName="Clipboard(?:Get|Set|Copy|Paste)"/);
 }
});
test('No global styling for a different mod, detached groups or missing child widgets',()=>{
 const a=sandbox('Preview');a.page.visible=true;a.page.SettingsCategoryName='AnotherMod';a.run();
 assert(!a.slots.paste0);assert(!a.slots.paste1);
 a.context.groups[1].parent=null;a.page.SettingsCategoryName='EversCrosshairs';a.advance(.3);
 assert(!a.slots.paste0);assert(!a.slots.paste1);assert(a.context.visible);
 a.context.groups[1].parent={parent:'settingsCanvas'};a.context.colorRows[0].ETB_Hex=null;a.advance(.3);
 assert(!a.slots.paste0);assert.equal(a.slots.paste1.SetVisibility,'Collapsed');assert(a.context.visible);
});
test('Swatches, F7 and both color rows use the same plain names and original colors',()=>{
 const labels=['White','Blue','Green','Lime','Orange','Red','Pink','Violet'];
 const swatches=[[1,1,1,1],[0,.65,1,1],[.04,1,.52,1],[.66,1,.03,1],[1,.49,.035,1],[1,.06,.027,1],[1,.09,.47,1],[.39,.17,1,1]];
 const a=preview(),b=sandbox('Live');b.run();b.press('F7');
 a.page.ScaleBox_ColorPreview.visible=true;a.advance(.2);assert.equal(a.slots.ECCaption.SetText,'BAR COLOR');
 for(let i=0;i<labels.length;i++){
   const button=a.slots['ECChip'+(i+1)];
   assert.equal(button.SetToolTipText,labels[i]);assert.deepEqual(button.SetBackgroundColor,swatches[i]);
   for(const row of a.context.colorRows.slice(0,2))row.CurrentColor=swatches[i];
   a.advance(.3);
   assert.equal(a.slots.caption0.SetText,'Bar color    /    '+labels[i]);
   assert.equal(a.slots.caption1.SetText,'Dot color    /    '+labels[i]);
   assert.equal(b.slots.value2.SetText,labels[i]);assert.equal(b.slots.value7.SetText,labels[i]);
   b.click('plus2');b.click('plus7');
 }
 a.picker.SettingName='CrosshairsDotColor';a.advance(.3);assert.equal(a.slots.ECCaption.SetText,'DOT COLOR');
 assert.equal(b.slots.value2.SetText,'White');
});

test('The selected mod has an inert category heading and an expanded body. The navigation tab and foreign groups stay usable.',()=>{
 for(const mode of ['Preview','Flat']){
  const a=sandbox(mode);a.page.visible=true;a.page.SettingsCategoryName='Other';a.run();
  assert(!a.slots.ownHeader);assert(!a.slots.ownArrow);assert(!a.slots.ownBody);
  a.page.SettingsCategoryName='EversCrosshairs';a.advance(.24);
  assert.equal(a.slots.ownHeader.SetVisibility,'HitTestInvisible');
  assert.equal(a.slots.ownHeader.SetIsEnabled,false);
  assert.equal(a.slots.ownArrow.SetVisibility,'Collapsed');
  assert.equal(a.slots.ownBody.SetVisibility,'SelfHitTestInvisible');
  assert.equal(a.slots.ownBody.SetIsEnabled,undefined);
  assert.deepEqual(a.slots.tab,{SetText:"Ever's Crosshairs"});
  assert(!a.slots.otherHeader);assert(!a.slots.otherArrow);assert(!a.slots.otherBody);
  a.slots.ownBody.SetVisibility='Collapsed';a.advance(.25);
  assert.equal(a.slots.ownBody.SetVisibility,'SelfHitTestInvisible');
  a.page.ScaleBox_ColorPreview.visible=true;a.advance(.24);a.click('ECChip2');
  assert.deepEqual(a.writes,['CrosshairsBarColor']);
 }
});

test('Text entry survives scans, changes to other settings and a rebuilt color row',()=>{
 for(const mode of ['Preview','Flat']){
  const a=preview(mode);
  for(const k of [0,1]){
    const field=a.slots['hex'+k];assert.equal(field.updates,1);
    field.pending=k?'03B':'FF11';
  }
  a.page.ScaleBox_ColorPreview.visible=true;a.advance(2);a.run('event');
  a.context.colorRows[0].CurrentColor=[1,0,0,1];a.advance(.5);
  assert.equal(a.slots.hex0.pending,'FF11');assert.equal(a.slots.hex1.pending,'03B');
  assert.equal(a.slots.hex0.updates,1);assert.equal(a.slots.hex1.updates,1);
  // Recover each part of the layout independently on a rebuilt row.
  a.slots.hex0.SetVisibility='Collapsed';a.slots.paste1.SetVisibility='Visible';a.advance(.4);
  assert.equal(a.slots.hex0.SetVisibility,'Visible');assert.equal(a.slots.paste1.SetVisibility,'Collapsed');
  assert.equal(a.slots.hex0.updates,2);assert.equal(a.slots.hex1.updates,2);
  assert.deepEqual(a.writes,[]);
 }
});
