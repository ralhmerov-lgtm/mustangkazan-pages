// Автостудия «Мустанг» — 3D-бокс на главном экране, 3D-примерка, запись и сертификаты.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {AZ_COLORS,AZ_FILMS} from './azbuka.js?v=4b097f0e';

const $=id=>document.getElementById(id);
const LEN=4.8;                                   // все машины приводим к длине 4,8 м
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=matchMedia('(max-width: 760px)').matches;
const rub=n=>n.toLocaleString('ru-RU')+' ₽';

/* ============ данные ============ */
const FILMS=[
  {fin:'gloss',name:'Глянец',list:[['Жёлтый «Мустанг»','#F5C21B'],['Чёрный','#0E0E10'],['Белый','#EDEDEA'],['Красный гоночный','#B3121B'],['Синий Майами','#1E5FD6'],['Изумруд','#0F5C4A'],
    ['Оранжевый','#E8590C'],['Лайм','#8BC34A'],['Бирюза','#1AA3A3'],['Небесный','#6CB4E4'],['Королевский синий','#1B2F8C'],['Фиолетовый','#5B2A86'],['Розовый','#E86A9A'],['Вишня','#7A0F24'],
    ['Бежевый','#D8C7A6'],['Оливка','#5D6532'],['Британский зелёный','#123B2A'],['Нардо серый','#8A8E91'],['Графит','#34373C'],['Мятный','#9ED9C3']]},
  {fin:'satin',name:'Сатин',list:[['Нардо серый','#7C8083'],['Сатин чёрный','#1C1D1F'],['Хаки','#5E6248'],['Песок','#B8A887'],['Сатин белый','#DAD6CC'],['Тёмно-синий','#1D2A44'],['Бордо','#5A1624'],['Серый шторм','#4B5157'],['Пыльная роза','#B88C8C'],['Шалфей','#8A9A82'],['Медный','#9A5A3A'],['Сатин жёлтый','#D9A914']]},
  {fin:'matte',name:'Мат',list:[['Мат чёрный','#1B1B1B'],['Стальной','#545A5F'],['Мат белый','#D8D8D4'],['Военный зелёный','#3F4A37'],['Мат красный','#8E1B1B'],['Мат синий','#22385E'],['Песчаный','#A89A7B'],['Мокрый асфальт','#3B3E42'],['Мат оранжевый','#C4561A'],['Мат фиолетовый','#3F2E5A']]},
  {fin:'metal',name:'Металлик',list:[['Графит','#3A3D42'],['Бордо','#5E1020'],['Шампань','#B89F7A'],['Полночь','#1C2542'],['Серебро','#A7ADB3'],['Бронза','#7A5A34'],['Изумруд металлик','#0E4A3C'],['Синий металлик','#1F4E9A'],['Красный металлик','#8A1520'],['Золото','#B08D3C']]},
  {fin:'chrome',name:'Хром',list:[['Хром серебро','#C9CDD2'],['Хром золото','#C9A548'],['Хром чёрный','#2A2C30'],['Хром розовое золото','#C98E7A'],['Хром синий','#3A6FB0']]}
];
const FIN={gloss:{roughness:.18,metalness:0,clearcoat:1,clearcoatRoughness:.03},satin:{roughness:.42,metalness:.05,clearcoat:.35,clearcoatRoughness:.35},
  matte:{roughness:.82,metalness:0,clearcoat:0,clearcoatRoughness:1},metal:{roughness:.32,metalness:.65,clearcoat:1,clearcoatRoughness:.05},chrome:{roughness:.06,metalness:1,clearcoat:0,clearcoatRoughness:0}};
const FIN_LABEL={gloss:'глянец',satin:'сатин',matte:'мат',metal:'металлик',chrome:'хром'};
// Ориентировочные цены по классу машины (I–III). Нижняя граница — из прайса студии.
// Цены по типу кузова: [легковой, кроссовер, джип и минивэн]. Оклейка — из прайса студии.
const CLS=['легковой','кроссовер','джип или минивэн'];
const PRICE={top:[25000,30000,35000],wrap:[190000,210000,250000],ppf:{anti:[30000,30000,30000],front:[45000,45000,45000],impact:[65000,65000,65000],full:[190000,210000,250000]}};
// Цены из прайса. Владелец меняет их в админке (/admin/) → data/content.json; здесь — запасные значения, если файл не загрузился.
// Калькуляторы берут число из текста цены («от 190 000 ₽» → 190000), а элементы с data-pr="ключ" на странице получают текст целиком.
const PR={moto:'от 70 000 ₽',ppf_el:'от 4 000 ₽',ppf_city:'30 000 ₽',ppf_std:'45 000 ₽',ppf_max:'от 65 000 ₽',wrap_car:'от 190 000 ₽',wrap_suv:'от 210 000 ₽',wrap_jeep:'от 250 000 ₽',wrap_parts:'от 5 000 ₽',
  vinyl_el:'от 10 000 ₽',antichrome:'от 10 000 ₽',tint_front:'от 3 000 ₽',tint_rear:'от 6 000 ₽',tint_ws:'от 4 000 ₽',tint_ath:'от 4 000 ₽',tint_cham:'от 5 000 ₽',
  tint_lights:'от 6 000 ₽',tint_remove:'от 1 000 ₽',armor_lights:'от 4 000 ₽',armor_glass:'от 20 000 ₽',armor_interior:'от 3 000 ₽',polish:'от 5 000 ₽',
  polish_lights:'от 3 000 ₽',ceramic:'от 8 000 ₽',clean:'от 5 000 ₽',presale:'от 15 000 ₽',alarm_fob:'от 29 000 ₽',noise_door:'от 18 000 ₽',noise_floor:'от 35 000 ₽',noise_roof:'от 10 000 ₽',
  noise_arches:'от 18 000 ₽',noise_trunk:'от 12 000 ₽',noise_hood:'в подарок',noise_dash:'от 25 000 ₽',noise_pack:'от 75 000 ₽',biled_std:'от 22 000 ₽',biled_pro:'от 45 000 ₽'};
const fp=t=>t.replace(/\{(\w+)\}/g,(m,k)=>PR[k]??m);   // «кузов {polish}» → «кузов от 5 000 ₽»
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Пакеты PPF студии. Капот всегда клеим целиком — наполовину не делаем.
const PACKS=[['anti','Зона риска — «Городской»','Капот целиком, фары, передняя часть крыши, зоны под ручками, зона погрузки багажника',1],
  ['front','Стандарт','Всё из «Городского» + передние крылья',2],
  ['impact','Максимальный','Всё из «Стандарта» + передний бампер, зеркала, внутренние пороги',3],
  ['full','Весь кузов','Каждая окрашенная деталь',4]];
const BASES=[['Белый','#EDEDEA'],['Чёрный','#0E0E10'],['Серый','#6E7276'],['Красный','#B3121B'],['Синий','#1E3F8C'],['Серебро','#B9BDC2']];
const TINT_X={ath:4000,cham:5000};   // атермальная и «хамелеон» — минимальная цена
const TINT={
  rear:{label:'Задняя полусфера',note:'заднее и задние боковые — любая',price:6000,opts:[['Без',null],['50%',.5],['35%',.35],['20%',.2],['15%',.15],['5%',.05]]},
  front:{label:'Передние боковые',note:'по закону — от 70%',price:3000,opts:[['Без',null],['AIR 80 · атермальная',.8,'ath'],['50%',.5],['35%',.35],['20%',.2]]},
  ws:{label:'Лобовое',note:'по закону — от 70%',price:4000,opts:[['Без',null],['AIR 80 · атермальная',.8,'ath'],['Хамелеон 75%',.75,'cham']]}
};
// Серии тонировочных плёнок LLumar. Цифра — светопропускание; оттенок немного отличается у серий.
const SERIES=[
  {k:'atr',name:'LLumar ATR',d:'металлизированная — хорошо отражает тепло, выгодная по цене',tone:[.018,.019,.022]},
  {k:'ctx',name:'LLumar CTX',d:'керамическая — не глушит связь, GPS и радио',tone:[.022,.024,.03]},
  {k:'irx',name:'LLumar IRX',d:'нанокерамика — максимум защиты от тепла при любой степени затемнения',tone:[.02,.022,.026]}
];
// Машины с 3D-моделью: [марка, модель, класс для цены, ключ модели]
const CARS3D=[['Audi','A6',1,'a6'],['Audi','Q7',3,'q7'],['Audi','RS Q8',3,'rsq8'],['Audi','TT Roadster',1,'auditt'],['BMW','5 Series',1,'bmw5'],['BMW','M4',1,'m4'],['BMW','X4',2,'bmwx4'],
  ['BMW','X5',3,'x5'],['BMW','X6',3,'x6'],['Chery','Tiggo 7 Pro',2,'tiggo7'],['Chery','Tiggo 8 Pro',2,'tiggo8'],['Ford','Mustang',1,'mustang'],['GMC','Hummer EV',3,'hummer'],['Haval','F7',2,'havalf7'],
  ['Honda','Civic',1,'civic'],['Hyundai','Ioniq 5',2,'ioniq5'],['Hyundai','Solaris',1,'solaris'],['Hyundai','Tucson',2,'tucson'],['Jetour','Dashing',2,'dashing'],['Kia','K5',1,'k5'],['Kia','Rio',1,'rio'],
  ['Kia','Sportage',2,'sportage'],['Lada','2107',1,'vaz2107'],['Lada','Granta',1,'granta'],['Lada','Niva',2,'niva'],['Lada','Priora',1,'priora'],['Lada','Vesta',1,'vesta'],['Lexus','ES',1,'es'],
  ['Lexus','RX',2,'rx'],['Mazda','CX-5',2,'cx5'],['Mercedes-Benz','C-Class',1,'cclass'],['Mercedes-Benz','E-Class',1,'eclass'],['Mercedes-Benz','G-Class',3,'gclass'],['Mercedes-Benz','SL65 AMG',1,'sl65'],['MINI','Countryman',2,'countryman'],
  ['Nissan','350Z',1,'n350z'],['Nissan','Skyline GT-R',1,'gtr'],['Nissan','X-Trail',2,'xtrail'],['Porsche','911',1,'p911'],['Porsche','Cayenne',3,'cayenne'],['Porsche','Macan',2,'macan'],['Porsche','Panamera',1,'panamera'],
  ['Renault','Duster',2,'duster'],['Škoda','Octavia',1,'octavia'],['Subaru','Legacy (2005)',1,'legacy05'],['Tesla','Model 3',1,'tesla3'],['Toyota','Camry',1,'camry'],['Toyota','Corolla',1,'corolla'],['Toyota','Land Cruiser Prado',3,'prado'],
  ['Toyota','RAV4',2,'rav4'],['Volkswagen','Passat B8',1,'passatb8'],['Volkswagen','Polo',1,'polo'],['Volkswagen','Tiguan',2,'tiguan'],['Volvo','EX30',2,'ex30'],['Volvo','V60 Polestar',1,'v60'],['УАЗ','Patriot',3,'patriot']];
// «Моей машины нет»: кузов × размер → похожая модель
const BODY={sedan:['Седан',['polo','camry','eclass']],cross:['Кроссовер',['tiguan','rav4','x5']],suv:['Джип / минивэн',['niva','prado','gclass']],coupe:['Купе',['mustang','m4','p911']]};
const SIZE=['Компактный','Средний','Бизнес'];
// Азбука Плёнок: прозрачные PPF (без чёрных), плёнки на лобовое, поиск по-русски
const AZ_BRAND={azbuka:'AzbukaPPF',vegopro:'VEGOPRO',nafilm:'NaFilm'};
const AZ_PPF=AZ_FILMS.filter(f=>AZ_BRAND[f.b]&&!/black/i.test(f.n)).map(f=>({...f,fin:/sat/i.test(f.n)?'satin':/mat|мат/i.test(f.n)?'matte':'gloss'}));
const AZ_WS=AZ_FILMS.filter(f=>f.b==='windshield');
const RU_Q={'красн':'red','бордо':'bordeaux wine','вишн':'cherry','син':'blue','голуб':'sky light blue','зел':'green','олив':'olive','бел':'white','черн':'black','чёрн':'black','сер':'grey gray','граф':'graphite','желт':'yellow','жёлт':'yellow','оранж':'orange','фиол':'purple violet','сирен':'lilac purple','роз':'pink rose','корич':'brown','беж':'beige sand','золот':'gold','серебр':'silver','бирюз':'tiffany turquoise','хамел':'flip candy magic','перелив':'flip candy magic','металл':'metal metallic','жидк':'liquid','мат':'matte','сатин':'satin','глянец':'gloss piano'};
const WRAP_F=[['all','Все'],['gloss','Глянец'],['satin','Сатин'],['matte','Мат'],['flip','С переливом']];

/* Отчёт о сбое 3D — в журнал сервера (без личных данных), чтобы видеть проблемные браузеры */
function report(where,why){ try{ navigator.sendBeacon?.('api/lead.php',new Blob([JSON.stringify({type:'diag',where,why:String(why).slice(0,200),ua:navigator.userAgent.slice(0,200)})],{type:'application/json'})); }catch(e){} }

/* ============ общее для 3D ============ */
const T_OF='float tAlong(vec3 p){ return (uLen*.5-p.z)/uLen; }';
function makeUniforms(){ return {uLen:{value:LEN},uHgt:{value:1.5},uMode:{value:0},uFront:{value:.34},uSill:{value:0},uRear:{value:1},uFrontT:{value:1},uWs:{value:1},uFrontK:{value:0},uWsK:{value:0},uBpil:{value:.5},uBelt:{value:0},
  uZF:{value:1.4},uZR:{value:-1.4},uYC:{value:.34},uRT:{value:.34},uRR:{value:.235},uXIn:{value:.58},uWheel:{value:0},uTone:{value:new THREE.Vector3(.018,.019,.022)},
  uFlipOn:{value:0},uFlip:{value:new THREE.Color()},uFS:{value:.17},uFE:{value:.57},uPpfOn:{value:0},uPpfR:{value:.8},uPpfCC:{value:0},
  uTT:{value:0},uTop:{value:new THREE.Color('#0e0e10')},uSplit:{value:.6},uTopR:{value:.18},uTopM:{value:0},uTopCC:{value:1},
  uNzA:{value:new THREE.Vector3()},uNzB:{value:new THREE.Vector3()},uNzH:{value:-1},uW:{value:1.9},uTime:{value:0},
  uWorn:{value:0},uWipe:{value:-1},uCarZ:{value:0}}; }   // «убитая» машина (главный экран): uWorn — сила износа, uWipe — докуда дошло преображение (0 — нос, 1 — корма)
function makePaint(U,color){
  const paint=new THREE.MeshPhysicalMaterial({color,envMapIntensity:1,side:THREE.DoubleSide,...FIN.gloss});
  paint.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW; uniform float uMode,uFront,uLen,uHgt,uSill,uFlipOn,uFS,uFE,uPpfOn,uPpfR,uPpfCC,uTT,uSplit,uTopR,uTopM,uTopCC; uniform vec3 uFlip,uTop,uNzA,uNzB; uniform float uNzH,uW,uTime,uWorn,uWipe,uCarZ; ${T_OF}
float hsh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z); }`).replace('#include <color_fragment>',`#include <color_fragment>
  float zoneK=0., topK=0., wornK=0., wipeEdge=0.;
  // «убитая» машина: выцветшая краска, грязь снизу, царапины; за линией преображения (uWipe) — чистая глянцевая плёнка
  if(uWorn>0.){ vec3 pl=vW-vec3(0.,0.,uCarZ); float t=tAlong(pl), y=pl.y/uHgt;
    wornK=uWorn*smoothstep(uWipe-.012,uWipe+.012,t);
    float big=vn(pl*1.4), mid=vn(pl*4.5), fine=vn(pl*22.);
    float dirt=clamp(smoothstep(.8,.05,y)*1.15+(big-.42)*1.4+(mid-.5)*.8,0.,1.);       // грязь гуще снизу, пятнами по всему кузову
    vec3 dull=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.35)*.3;   // выцветшая краска
    vec3 worn=mix(dull,mix(vec3(.13,.10,.065),vec3(.06,.05,.04),fine),dirt)*(.82+.36*fine);
    float scr=step(.9,vn(vec3(pl.x*2.5,pl.y*90.+pl.z*12.,pl.z*2.5)))*step(.4,mid);      // царапины
    worn=mix(worn,vec3(.55,.54,.5),scr*.7);
    diffuseColor.rgb=mix(diffuseColor.rgb,worn,wornK);
    wipeEdge=uWorn*exp(-pow((t-uWipe)/.014,2.))*step(-.03,uWipe); }
  if(uFlipOn>0.5){ float fr=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor.rgb=mix(diffuseColor.rgb,uFlip,smoothstep(uFS,uFE,fr)); }
  // зоны шумоизоляции: A = двери, пол, потолок; B = арки, багажник, капот. uNzH — зона под курсором.
  if(dot(uNzA,uNzA)+dot(uNzB,uNzB)>0.||uNzH>=0.){ float t=tAlong(vW), y=vW.y/uHgt, ax=abs(vW.x)/(uW*.5);
    float za=abs(t-.18), zr=abs(t-.8); float ar=min(length(vec2(za*uLen,vW.y-.34)),length(vec2(zr*uLen,vW.y-.34)));
    float z[6]; z[0]=step(.3,t)*step(t,.72)*step(.2,y)*step(y,uSplit)*step(.55,ax);
    z[1]=step(y,.2)*step(.12,t)*step(t,.88)*(1.-step(ar,.52)); z[2]=step(uSplit,y);
    z[3]=step(ar,.52)*step(.3,ar)*step(y,.62); z[4]=step(.8,t)*step(.42,y)*step(y,uSplit+.02); z[5]=step(t,.26)*step(.45,y)*step(y,uSplit+.02);
    float on[6]; on[0]=uNzA.x; on[1]=uNzA.y; on[2]=uNzA.z; on[3]=uNzB.x; on[4]=uNzB.y; on[5]=uNzB.z;
    float k=0.; for(int i=0;i<6;i++){ float hov=abs(uNzH-float(i))<.5?1.:0.; k=max(k,z[i]*max(on[i],hov*.6)); }
    float s=.55+.45*step(.5,fract((vW.x+vW.y+vW.z)*14.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.72,.02),k*s*.85); }
  if(uTT>0.5){ topK=smoothstep(uSplit-.004,uSplit+.004,vW.y/uHgt); diffuseColor.rgb=mix(diffuseColor.rgb,uTop,topK); }
  if(uMode>0.5){ float t=tAlong(vW), y=vW.y/uHgt, ax=abs(vW.x)/(uW*.5);
    // «Городской»: капот целиком, фары, передняя часть крыши, зоны под ручками, зона погрузки
    float hood=step(t,.35)*step(.42,y)*step(y,uSplit+.05)*step(ax,.82);
    float lights=step(t,.07)*step(.38,y)*step(y,.64);
    float roof=step(.86,y)*step(t,.52);
    float handles=step(.86,ax)*step(.48,y)*step(y,.62)*min(1.,step(abs(t-.44),.04)+step(abs(t-.66),.04));
    float load=step(.9,t)*step(.34,y)*step(y,.58);
    float z=max(max(hood,lights),max(roof,max(handles,load)));
    // «Стандарт»: + передние крылья; «Максимальный»: + передний бампер и зеркала
    float fend=step(t,.32)*step(.7,ax)*step(.16,y)*step(y,uSplit+.05);
    float bump=step(t,.1)*step(y,.58);
    float mirr=step(abs(t-.34),.06)*step(.88,ax)*step(uSplit-.06,y)*step(y,uSplit+.14);
    if(uMode>1.5) z=max(z,fend); if(uMode>2.5) z=max(z,max(bump,mirr));
    bool inZ=uMode>3.5||z>.5;
    if(inZ){ zoneK=uPpfOn; float s=step(.55,fract((vW.x+vW.y+vW.z)*16.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.72,.02),(.3+.6*s)*(1.-.55*uPpfOn)); } }`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n  roughnessFactor=mix(mix(mix(roughnessFactor,uTopR,topK),uPpfR,zoneK),.9,wornK);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n  totalEmissiveRadiance+=vec3(1.,.78,.12)*wipeEdge*2.2;')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n  metalnessFactor=mix(metalnessFactor,uTopM,topK);')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n  #ifdef USE_CLEARCOAT\n  material.clearcoat=mix(mix(mix(material.clearcoat,uTopCC,topK),uPpfCC,zoneK),0.,wornK);\n  #endif\n  material.specularColor*=1.-.8*wornK; material.specularF90*=1.-.8*wornK;');
  };
  return paint;
}
function glassPatch(m,U,keepMap){
  m.transparent=true; m.depthWrite=false; m.roughness=0; m.metalness=0; m.envMapIntensity=2.6; if(!keepMap){ m.map=null; m.color.set(0xffffff); }
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW; varying vec3 vWN; uniform float uRear,uFrontT,uWs,uFrontK,uWsK,uLen,uHgt,uBpil,uBelt; uniform vec3 uTone; ${T_OF}`).replace('#include <color_fragment>',`#include <color_fragment>
    float y=vW.y/uHgt, t=tAlong(vW);
    if(y>uBelt){ float fwd=vWN.z; diffuseColor.rgb=vec3(.55,.6,.62); diffuseColor.a=.14; float vlt=1., kind=0.;
      if(fwd>.35){ vlt=uWs; kind=uWsK; } else if(fwd<-.35){ vlt=uRear; } else if(t<uBpil){ vlt=uFrontT; kind=uFrontK; } else { vlt=uRear; }
      float k=1.-vlt; vec3 tc=kind>1.5?vec3(.22,.12,.42):(kind>.5?vec3(.05,.14,.2):uTone);
      diffuseColor.rgb=mix(diffuseColor.rgb,tc,kind>.5?.45:k); diffuseColor.a=mix(diffuseColor.a,.97,k*.98);
    } else { diffuseColor.a=max(diffuseColor.a,.35); }`);
  };
  m.needsUpdate=true;
}
function wheelPatch(m,U){
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWh;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWh=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWh; uniform float uZF,uZR,uYC,uRT,uRR,uXIn,uWheel;
float wheelPart(){ if(uWheel<.5||abs(vWh.x)<uXIn) return 0.; float d=min(length(vec2(vWh.y-uYC,vWh.z-uZF)),length(vec2(vWh.y-uYC,vWh.z-uZR))); return d<uRR?2.:(d<uRT?1.:0.); }`)
    .replace('#include <color_fragment>',`#include <color_fragment>
    float wp=wheelPart(); if(wp>1.5) diffuseColor.rgb=vec3(.42,.43,.45)*(.55+.45*diffuseColor.r); else if(wp>.5) diffuseColor.rgb=vec3(.035);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n    if(wp>1.5) roughnessFactor=.28; else if(wp>.5) roughnessFactor=.88;')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n    if(wp>1.5) metalnessFactor=.85; else if(wp>.5) metalnessFactor=0.;');
  };
  m.needsUpdate=true;
}
function plateTexture(){
  const c=document.createElement('canvas'); c.width=1024; c.height=512; const x=c.getContext('2d');
  x.fillStyle='#e9e9e6'; x.fillRect(0,0,1024,512); const y0=167,h=186;
  x.fillStyle='#f4f4f1'; x.fillRect(6,y0+4,1012,h-8); x.lineWidth=10; x.strokeStyle='#111'; x.strokeRect(12,y0+10,1000,h-20); x.fillRect(760,y0+10,6,h-20);
  x.fillStyle='#111'; x.textBaseline='middle'; x.textAlign='center'; x.font='800 118px "Arial Narrow","Arial",sans-serif'; x.fillText('МУСТАНГ',392,y0+h/2+6);
  x.font='800 84px "Arial",sans-serif'; x.fillText('116',890,y0+h/2-18); x.font='700 40px "Arial",sans-serif'; x.fillText('RUS',872,y0+h/2+50);
  x.fillStyle='#fff'; x.fillRect(930,y0+h/2+36,40,9); x.fillStyle='#1d4fb8'; x.fillRect(930,y0+h/2+45,40,9); x.fillStyle='#d52b1e'; x.fillRect(930,y0+h/2+54,40,9);
  const t=new THREE.CanvasTexture(c); t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}

// В демо модели лежат как base64-текст (площадка не отдаёт .glb); на хостинге грузится обычный .glb.
let REG=null;
async function registry(){ if(!REG) REG=await (await fetch('models3d/registry.json?v=b73fabad')).json(); return REG; }
// Версия 3D-файлов: сборка (build_dist.py) подставляет сюда хеш моделей — после обновления телефоны сразу берут новые, а не старые из кэша.
const MV='3a76bf52';
const BYTES={};   // скачанные модели — второй раз не качаем
function glbBytes(k){
  return BYTES[k]||(BYTES[k]=(async()=>{
    // на медленной связи первая попытка может сорваться — пробуем ещё раз, прежде чем сдаться
    for(let i=0;i<2;i++){ try{ const r=await fetch(`models3d/${k}.glb?v=${MV}`); if(r.ok&&!/html/.test(r.headers.get('content-type')||'')) return await r.arrayBuffer(); if(r.status===404) break; }catch(e){ if(i) throw e; } }
    const t=await fetch(`models3d/${k}.glb.txt`); if(!t.ok) throw new Error('model '+k+' '+t.status);
    const raw=atob((await t.text()).trim()), bin=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bin[i]=raw.charCodeAt(i); return bin.buffer;
  })());
}
async function fetchGLB(k){ const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); return loader.parseAsync((await glbBytes(k)).slice(0),''); }
const ROT={'+z':0,'-z':Math.PI,'+x':-Math.PI/2,'-x':Math.PI/2};
const rx=l=>(l||[]).map(s=>new RegExp(s)), hit=(n,l)=>l.some(r=>r.test(n));
// Загружает машину, раскладывает материалы и приводит к общему виду: перёд в +Z, длина 4,8 м, колёса на полу.
async function buildCar(k,U,paint){
  const cfg=(await registry()).find(c=>c.k===k); const g=await fetchGLB(k);
  const car=new THREE.Group(), inner=g.scene; inner.rotation.y=ROT[cfg.front]||0; car.add(inner); car.updateMatrixWorld(true);
  const Pn=rx(cfg.paint), pbox=new THREE.Box3();
  inner.traverse(o=>{ if(o.isMesh&&(Array.isArray(o.material)?o.material:[o.material]).some(m=>hit(m.name||'',Pn))) pbox.expandByObject(o); });
  if(!pbox.isEmpty()){ const pad=pbox.getSize(new THREE.Vector3()).multiplyScalar(.12); pbox.min.sub(pad); pbox.max.add(pad);
    inner.traverse(o=>{ if(o.isMesh&&!pbox.containsPoint(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()))) o.visible=false; }); }
  const visBox=()=>{ const b=new THREE.Box3(); car.updateMatrixWorld(true); inner.traverse(o=>{ if(o.isMesh&&o.visible) b.expandByObject(o) }); return b; };
  let box=visBox(), size=box.getSize(new THREE.Vector3()); car.scale.setScalar(LEN/Math.max(size.x,size.z));
  box=visBox(); const c=box.getCenter(new THREE.Vector3()); car.position.set(-c.x,-box.min.y,-c.z); box=visBox(); size=box.getSize(new THREE.Vector3());
  U.uHgt.value=size.y; U.uW.value=size.x; U.uBelt.value=cfg.belt||0; U.uBpil.value=cfg.bpil||.5;
  const G=rx(cfg.glass),Ti=rx(cfg.tire),Ri=rx(cfg.rim), atlas=[], glassObjs=[];
  inner.traverse(o=>{ if(!o.isMesh) return; o.castShadow=true;
    if(!o.geometry.attributes.normal) o.geometry.computeVertexNormals();   // у части моделей нет нормалей
    const ms=Array.isArray(o.material)?o.material:[o.material];
    ms.forEach((m,i)=>{ const n=m.name||'';
      if(hit(n,Pn)){ if(Array.isArray(o.material)) o.material[i]=paint; else o.material=paint; return; }
      if(hit(n,G)){ glassPatch(m,U,!!cfg.belt); glassObjs.push(o); return; }
      if(cfg.plate&&n===cfg.plate){ m.map=plateTexture(); m.metalness=0; m.roughness=.45; m.envMapIntensity=.6; m.needsUpdate=true; return; }
      if(hit(n,Ti)){ m.color.set(0x0b0b0b); m.metalness=0; m.roughness=.88; m.envMapIntensity=.6; m.needsUpdate=true; return; }
      if(hit(n,Ri)){ m.color.set(0x8a8d92); m.metalness=.9; m.roughness=.28; m.envMapIntensity=1.8; m.needsUpdate=true; return; }
      if(m.isMeshStandardMaterial) m.envMapIntensity=1.7;
      if(cfg.wheelHack){ wheelPatch(m,U); atlas.push(o); }
    }); });
  U.uWheel.value=0;
  // линия раздела «верх / низ» для двухцветной оклейки — по нижнему краю боковых стёкол
  // берём только боковые стёкла у дверей: середина машины по длине, у борта по ширине
  { const v=new THREE.Vector3(); let ym=Infinity; car.updateMatrixWorld(true);
    glassObjs.forEach(o=>{ if(!o.visible) return; const p=o.geometry.attributes.position; const st=Math.max(1,Math.floor(p.count/4000));
      for(let i=0;i<p.count;i+=st){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); if(Math.abs(v.z)<LEN*.14&&Math.abs(v.x)>size.x*.3&&v.y<ym) ym=v.y; } });
    const f=ym/size.y; U.uSplit.value=cfg.split||(f>.4&&f<.8?f+.012:.6);
    // граница «передние / задние боковые» для тонировки — по центральной стойке: самый широкий просвет между боковыми стёклами
    // в середине машины. Без этого задняя тонировка налезала на передние двери.
    if(!cfg.bpil){ const N=100, has=new Uint8Array(N);
      glassObjs.forEach(o=>{ if(!o.visible) return; const p=o.geometry.attributes.position; const st=Math.max(1,Math.floor(p.count/6000));
        for(let i=0;i<p.count;i+=st){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
          if(Math.abs(v.x)>size.x*.32&&v.y>ym+.04&&v.y<size.y*.95){ const t=(LEN*.5-v.z)/LEN; if(t>0&&t<1) has[Math.floor(t*N)]=1; } } });
      // ищем внутри полосы боковых стёкол (от передней до задней кромки), отступив по краям: у кромок бывают стыки форточек
      let f=has.indexOf(1), l=has.lastIndexOf(1), best=0, at=-1; const lo=f+(l-f)*.28, hi=f+(l-f)*.8;
      for(let i=f+1;i<l;i++){ if(has[i]||!has[i-1]) continue; let j=i; while(j<l&&!has[j]) j++; const c=(i+j)/2;
        if(c>lo&&c<hi&&j-i>best){ best=j-i; at=c/N; } i=j; }
      U.uBpil.value=best>=1&&at>.47&&at<.63?at:.55; }   // стойка у седанов и кроссоверов — на 52–58% длины; вне разумного — 55%
  }
  if(cfg.wheelHack&&atlas.length){ const v=new THREE.Vector3(), zs=[];
    atlas.forEach(o=>{ const p=o.geometry.attributes.position; for(let i=0;i<p.count;i+=3){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); if(v.y<.03&&Math.abs(v.x)>size.x*.2) zs.push(v.z); } });
    const f=zs.filter(z=>z>0), r=zs.filter(z=>z<0), avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
    if(f.length&&r.length){ const R=.0706*LEN; U.uZF.value=avg(f); U.uZR.value=avg(r); U.uYC.value=R; U.uRT.value=R; U.uRR.value=R*.69; U.uXIn.value=size.x*.27; U.uWheel.value=1; } }
  // двери на петлях (у моделей, где двери — отдельные детали): поворачиваем вокруг переднего края
  const doors=[]; car.updateMatrixWorld(true);
  (cfg.doors||[]).forEach(re=>{ const R=new RegExp(re), objs=[]; inner.traverse(o=>{ if(o.name&&R.test(o.name)&&!objs.some(p=>{ let q=o.parent; while(q){ if(q===p) return true; q=q.parent; } return false; })) objs.push(o); });
    if(!objs.length) return; const b=new THREE.Box3(); objs.forEach(o=>b.expandByObject(o)); const c=b.getCenter(new THREE.Vector3());
    const hinge=new THREE.Vector3(c.x<0?b.min.x:b.max.x,c.y,b.max.z), pivot=new THREE.Group(); pivot.position.copy(car.worldToLocal(hinge.clone())); car.add(pivot); pivot.updateMatrixWorld(true);
    objs.forEach(o=>pivot.attach(o)); doors.push({pivot,sign:c.x<0?1:-1,open:0,target:0,box:b}); });
  // если двери — отдельные детали, граница тонировки точно по заднему краю передней двери
  if(!cfg.bpil&&doors.length>=2){ const zmax=Math.max(...doors.map(d=>d.box.max.z)), front=doors.filter(d=>d.box.max.z>zmax-.3);
    const t=(LEN*.5-Math.min(...front.map(d=>d.box.min.z)))/LEN; if(t>.3&&t<.75) U.uBpil.value=t; }
  // колёса (у моделей, где каждое колесо — отдельная деталь): ось вращения — поперёк машины (x), центр — середина колеса
  const wheels=[]; let wheelR=.34;
  (cfg.wheels||[]).forEach(re=>{ const R=new RegExp(re), objs=[]; inner.traverse(o=>{ if(o.name&&R.test(o.name)&&!objs.some(p=>{ let q=o.parent; while(q){ if(q===p) return true; q=q.parent; } return false; })) objs.push(o); });
    if(!objs.length) return; const b=new THREE.Box3(); objs.forEach(o=>b.expandByObject(o,true)); wheelR=b.getSize(new THREE.Vector3()).y/2;   // true — точно по вершинам, иначе центр смещён и колесо «восьмерит»
    const pivot=new THREE.Group(); pivot.position.copy(car.worldToLocal(b.getCenter(new THREE.Vector3()))); car.add(pivot); pivot.updateMatrixWorld(true);
    objs.forEach(o=>pivot.attach(o)); wheels.push(pivot); });
  // повернуть колёса так, будто машина проехала dist метров вперёд (назад — отрицательное)
  const roll=dist=>wheels.forEach(w=>{ w.rotation.x+=dist/wheelR; });
  return {car,size,cfg,doors,wheels,roll};
}

// Лёгкое вращение камеры: тянуть мышью или пальцем по горизонтали. Колесо мыши не трогаем — оно листает страницу.
function orbit(canvas,camera,o){
  const s={az:o.az,pol:o.pol,dist:o.dist,taz:o.az,tpol:o.pol,tdist:o.dist,target:o.target.clone(),auto:!reduce&&o.auto,drag:null};
  canvas.style.touchAction='pan-y';
  canvas.addEventListener('pointerdown',e=>{ s.drag={x:e.clientX,y:e.clientY,az:s.taz,pol:s.tpol,id:e.pointerId,touch:e.pointerType==='touch'}; s.auto=false; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
  canvas.addEventListener('pointermove',e=>{ if(!s.drag) return; const r=canvas.getBoundingClientRect();
    s.taz=s.drag.az-(e.clientX-s.drag.x)/r.width*Math.PI*1.4;
    if(!s.drag.touch) s.tpol=Math.min(o.polMax,Math.max(o.polMin,s.drag.pol-(e.clientY-s.drag.y)/r.height*1.4)); });
  const end=()=>{ s.drag=null; canvas.classList.remove('grab'); };
  canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',end);
  s.set=(az,pol,dist)=>{ s.taz=az; if(pol!=null) s.tpol=pol; if(dist!=null) s.tdist=dist; s.auto=false; };
  s.update=dt=>{ if(s.auto) s.taz+=dt*o.speed; const k=1-Math.pow(.001,dt);
    s.az+=(s.taz-s.az)*k; s.pol+=(s.tpol-s.pol)*k; s.dist+=(s.tdist-s.dist)*k;
    camera.position.set(s.target.x+s.dist*Math.sin(s.pol)*Math.sin(s.az), s.target.y+s.dist*Math.cos(s.pol), s.target.z+s.dist*Math.sin(s.pol)*Math.cos(s.az));
    camera.lookAt(s.target); };
  return s;
}
function makeRenderer(canvas){
  // сглаживание включено и на телефонах; чёткость — до 2× (экраны телефонов плотные, на 1,25× модели выглядели размыто)
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  r.userData={maxPR:Math.min(devicePixelRatio,small?2:1.6),minPR:small?1:.7}; r.setPixelRatio(r.userData.maxPR);
  r.toneMapping=THREE.ACESFilmicToneMapping; r.outputColorSpace=THREE.SRGBColorSpace; return r;
}
// Если кадры идут медленно — снижаем чёткость, если быстро — возвращаем. Так сайт не тормозит на слабых ноутбуках и телефонах.
function adaptive(renderer,onResize){
  let acc=0,n=0;
  return dt=>{ acc+=dt; n++; if(n<45) return; const ms=acc/n*1000; acc=0; n=0; const pr=renderer.getPixelRatio();
    if(ms>24&&pr>renderer.userData.minPR){ renderer.setPixelRatio(Math.max(renderer.userData.minPR,pr-.2)); onResize(); }
    else if(ms<14&&pr<renderer.userData.maxPR){ renderer.setPixelRatio(Math.min(renderer.userData.maxPR,pr+.1)); onResize(); } };
}
// рендерим только когда блок на экране
function runWhenVisible(el,tick){
  const inView=()=>{ const r=el.getBoundingClientRect(); return r.bottom>-100&&r.top<innerHeight+100; };
  let on=inView(), last=performance.now(), n=0;
  const loop=t=>{ requestAnimationFrame(loop); if(++n%15===0) on=inView(); const dt=Math.min(.05,Math.max(0,(t-last)/1000)); last=t; if(on) tick(dt); };
  requestAnimationFrame(loop);
}

/* ============ бокс детейлинга ============ */
// basic=true — версия для карты отражений (без света, только яркость материалов), floorY — где пол относительно центра съёмки.
function buildBay(basic,floorY,logoTex){
  const G=new THREE.Group(), W=22, D=24, H=5.2;
  const mat=(c,k=1,o={})=>basic?new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide,toneMapped:false,...o}):new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0,...o});
  const glow=(c,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),toneMapped:false,side:THREE.DoubleSide});
  const add=(geo,m,x,y,z,rx=0,ry=0)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y+floorY,z); o.rotation.set(rx,ry,0); G.add(o); return o; };
  // стены и потолок
  const room=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),basic?mat(0x121214):new THREE.MeshStandardMaterial({color:0x1a1a1d,roughness:.9,side:THREE.BackSide}));
  room.position.y=H/2+floorY; G.add(room);
  if(basic) add(new THREE.PlaneGeometry(W,D),mat(0x2a2a2e),0,.001,0,-Math.PI/2);
  // вертикальные световые полосы на боковых стенах
  for(let z=-10.4;z<=10.4;z+=1.6){ add(new THREE.PlaneGeometry(.07,3.1),glow('#ffffff',basic?4:2.2),-W/2+.02,H/2,z,0,Math.PI/2); add(new THREE.PlaneGeometry(.07,3.1),glow('#ffffff',basic?4:2.2),W/2-.02,H/2,z,0,-Math.PI/2); }
  // жёлтая линия вдоль стен у пола и на задней стене
  add(new THREE.PlaneGeometry(D,.05),glow('#F5C21B',basic?5:2.4),-W/2+.02,.35,0,0,Math.PI/2);
  add(new THREE.PlaneGeometry(D,.05),glow('#F5C21B',basic?5:2.4),W/2-.02,.35,0,0,-Math.PI/2);
  add(new THREE.PlaneGeometry(6.4,.07),glow('#F5C21B',basic?6:2.6),0,1.15,-D/2+.03);
  // логотип на задней стене
  if(logoTex&&!basic){ const l=add(new THREE.PlaneGeometry(3.4,3.4*384/520),new THREE.MeshBasicMaterial({map:logoTex,transparent:true,toneMapped:false}),0,2.75,-D/2+.04); l.renderOrder=2; }
  // шестиугольные светильники на потолке — фирменные соты, как на логотипе
  const r=.62, bars=[], sq3=Math.sqrt(3);
  for(let col=-5;col<=5;col++) for(let row=-7;row<=7;row++){
    const cx=col*1.5*r, cz=row*sq3*r+(Math.abs(col)%2)*sq3*r/2; if(Math.abs(cx)>4.2||Math.abs(cz)>6.4) continue;
    for(let i=0;i<6;i++){ const a=(i*60+30)*Math.PI/180; bars.push([cx+Math.cos(a)*r*sq3/2, cz+Math.sin(a)*r*sq3/2, a]); } }
  const barGeo=new THREE.BoxGeometry(.05,.04,r*.96), im=new THREE.InstancedMesh(barGeo,glow('#ffffff',basic?9:3.2),bars.length), m4=new THREE.Matrix4(), q=new THREE.Quaternion();
  bars.forEach(([x,z,a],i)=>{ q.setFromAxisAngle(new THREE.Vector3(0,1,0),-a); m4.compose(new THREE.Vector3(x,H-.06+floorY,z),q,new THREE.Vector3(1,1,1)); im.setMatrixAt(i,m4); });
  G.add(im);
  const frameM=glow('#ffffff',basic?7:2.6);
  add(new THREE.BoxGeometry(9,.04,.05),frameM,0,H-.06,-6.8); add(new THREE.BoxGeometry(9,.04,.05),frameM,0,H-.06,6.8);
  add(new THREE.BoxGeometry(.05,.04,13.6),frameM,-4.5,H-.06,0); add(new THREE.BoxGeometry(.05,.04,13.6),frameM,4.5,H-.06,0);
  return G;
}

/* ============ ГЛАВНЫЙ ЭКРАН: машина в боксе ============ */
/* ============ обстановка бокса на главном экране: стеллажи, инструмент и мастера ============ */
// Грузится после машины — первый экран её не ждёт. Предметы стоят у стен, дальше круга, по которому ходит камера, и машину не заслоняют.
// Модели — Sketchfab, CC BY (авторы — в models3d/props/CREDITS.txt), мастера — Renderpeople «Nathan Animated 003».
// Мастер — одна и та же модель со скелетом: ходьба — готовая анимация (на месте, двигаем сами),
// рабочие позы собраны поворотом костей поверх первого кадра ходьбы (углы в градусах, ось z — «вперёд/назад» для рук, ног и спины).
const WORK_POSE={
  squat:{drop:-.57,bones:{upperleg_r_081:[0,0,95],upperleg_l_074:[0,0,85],lowerleg_r_082:[0,0,-125],lowerleg_l_075:[0,0,-120],foot_r_083:[0,0,30],foot_l_076:[0,0,30],
    spine_01_03:[0,0,-15],spine_02_04:[0,0,-10],upperarm_r_049:[0,0,-75],lowerarm_r_050:[0,0,-35],upperarm_l_024:[0,0,-45],lowerarm_l_025:[0,0,-60]},
    // полировка: рука описывает круги
    move:(t,P)=>{ P.upperarm_r_049=[0,10*Math.cos(t*4),-75+10*Math.sin(t*4)]; P.lowerarm_r_050=[0,0,-35+8*Math.sin(t*4+1)]; P.spine_02_04=[0,2*Math.cos(t*4),-10]; }},
  bend:{drop:0,bones:{hip_02:[0,0,-30],upperleg_r_081:[0,0,30],upperleg_l_074:[0,0,26],lowerleg_r_082:[0,0,8],lowerleg_l_075:[0,0,8],spine_01_03:[0,0,-15],
    spine_02_04:[0,0,-12],spine_03_05:[0,0,-6],neck_06:[0,0,22],upperarm_r_049:[0,0,-70],lowerarm_r_050:[0,0,-20],upperarm_l_024:[0,0,-55],lowerarm_l_025:[0,0,-30]},
    // протирка: рука ходит из стороны в сторону, корпус чуть следует за ней
    move:(t,P)=>{ P.upperarm_r_049=[0,28*Math.sin(t*2.6),-70+6*Math.cos(t*5.2)]; P.spine_03_05=[0,5*Math.sin(t*2.6),-6]; }}};
function makeWorker(g,fit,shirt){
  const root=fit(g.scene,1.8), body=g.scene, y0=body.position.y;
  body.traverse(o=>{ o.frustumCulled=false; if(shirt&&o.isMesh){ o.material=o.material.clone(); o.material.map=shirt; } });   // чёрная футболка с логотипом студии
  const mix=new THREE.AnimationMixer(body), walk=mix.clipAction(g.animations[0]); walk.play(); mix.setTime(0);
  const bones={}; body.traverse(o=>{ if(o.isBone) bones[o.name.replace(/^.*_walking_/,'')]=o; });
  const base={}; for(const k in bones) base[k]=bones[k].quaternion.clone();
  const q=new THREE.Quaternion(), e=new THREE.Euler(), from={}; let mode='walk', blend=1, t=0;
  const apply=P=>{ for(const k in P){ const b=bones[k]; if(!b) continue; e.set(P[k][0]*Math.PI/180,P[k][1]*Math.PI/180,P[k][2]*Math.PI/180); b.quaternion.copy(base[k]).multiply(q.setFromEuler(e)); } };
  return {root, set mode(m){ if(m===mode) return; mode=m; blend=0; if(m!=='walk'){ walk.stop(); for(const k in bones) from[k]=bones[k].quaternion.clone(); } else walk.play(); },
    get mode(){ return mode; }, speed(v){ walk.timeScale=v; },
    update(dt){ t+=dt; if(mode==='walk'){ mix.update(dt); body.position.y=y0; return; }
      const W=WORK_POSE[mode], P={...W.bones}; W.move(t,P); for(const k in bones) bones[k].quaternion.copy(base[k]); apply(P);
      if(blend<1){ blend=Math.min(1,blend+dt*2.5); for(const k in from) bones[k].quaternion.copy(from[k].clone().slerp(bones[k].quaternion,blend)); }
      body.position.y=y0+W.drop*blend; } };
}
// Неподвижную обстановку склеиваем: все детали с одинаковым материалом — в одну геометрию (одна отрисовка вместо десятков).
function bakeStatic(root){
  root.updateMatrixWorld(true); const by=new Map();
  root.traverse(o=>{ if(!o.isMesh) return; const g=o.geometry, ng=new THREE.BufferGeometry();
    for(const k of ['position','normal','uv']){ const a=g.attributes[k]; if(!a) continue; const n=a.itemSize, arr=new Float32Array(a.count*n);
      const get=[a.getX,a.getY,a.getZ,a.getW].map(f=>f.bind(a)); for(let i=0;i<a.count;i++) for(let j=0;j<n;j++) arr[i*n+j]=get[j](i);   // getX/Y/Z сами раскрывают сжатые (normalized) значения
      ng.setAttribute(k,new THREE.BufferAttribute(arr,n)); }
    ng.setIndex(g.index?new THREE.BufferAttribute(Uint32Array.from(g.index.array),1):new THREE.BufferAttribute(Uint32Array.from({length:ng.attributes.position.count},(_,i)=>i),1));
    ng.applyMatrix4(o.matrixWorld); if(!ng.attributes.normal) ng.computeVertexNormals();
    const e=by.get(o.material)||by.set(o.material,[]).get(o.material); e.push(ng); });
  const out=new THREE.Group();
  by.forEach((list,m)=>{ const keys=['position','normal','uv'].filter(k=>list.every(g=>g.attributes[k])); list.forEach(g=>{ for(const k in g.attributes) if(!keys.includes(k)) g.deleteAttribute(k); });
    const geo=mergeGeometries(list,false); if(geo){ const mesh=new THREE.Mesh(geo,m); mesh.matrixAutoUpdate=false; out.add(mesh); } });
  out.matrixAutoUpdate=false; return out;
}
async function furnishBay(scene){
  const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), get=k=>L.loadAsync(`models3d/props/${k}.glb?v=${MV}`).catch(()=>null);
  // [модель, высота в метрах, где стоит: x, z, поворот] — у стен (стены — ±11 и ±12); камера ходит по радиусу ~9,5 м
  const H=Math.PI/2, SET=[
    ['rack',2.1,[[-5.2,-11.45,0],[-2.8,-11.45,0],[3.2,-11.45,0],[-10.65,-5.6,H],[-10.65,-3.2,H],[10.65,4.5,-H],[10.65,6.9,-H],[-3,11.45,Math.PI],[-.6,11.45,Math.PI]]],
    ['pegbench',1.8,[[6.9,-11.35,0],[5.2,11.35,Math.PI]]], ['bench',2.3,[[10.1,-10.8,0]]],
    ['tires',1,[[-10.25,.6,0],[-9.2,-10.9,.6],[10.2,9.6,0],[9.1,10.6,1]]], ['vacuum',.75,[[-10.2,2.3,H],[8.6,-9.9,-.4]]],
    ['extinguisher',.6,[[-10.6,4.2,H],[10.6,1.8,-H],[2,-11.6,0],[-6.8,11.6,Math.PI]]], ['cart',.95,[[10.15,-4.2,-H],[-7.6,-10.6,.3],[2.6,10.5,Math.PI]]],
    ['ladder',1.8,[[10.55,-1.2,-H],[-10.55,7.4,H]]]];
  const shirtP=new THREE.TextureLoader().loadAsync(`models3d/props/master-shirt.webp?v=${MV}`).then(t=>{ t.flipY=false; t.colorSpace=THREE.SRGBColorSpace; return t; }).catch(()=>null);
  const [shirt,m1,m2,m3,...models]=await Promise.all([shirtP,get('master'),get('master'),get('master'),...SET.map(([k])=>get(k))]);
  // приводим к нужной высоте и ставим на пол центром в начало координат
  const fit=(o,h)=>{ const b=new THREE.Box3().setFromObject(o); o.scale.multiplyScalar(h/b.getSize(new THREE.Vector3()).y); o.updateMatrixWorld(true);
    b.setFromObject(o); const c=b.getCenter(new THREE.Vector3()); o.position.sub(new THREE.Vector3(c.x,b.min.y,c.z)); const g=new THREE.Group(); g.add(o); return g; };
  const stat=new THREE.Group();
  SET.forEach(([k,h,at],i)=>{ if(!models[i]) return; const G=fit(models[i].scene,h);
    at.forEach(([x,z,r])=>{ const g=G.clone(true); g.position.set(x,0,z); g.rotation.y=r; stat.add(g); }); });
  const L1=o=>{ o.traverse(q=>q.layers.set(1)); return o; };   // слой 1: камера видит, зеркальный пол не отражает — вдвое меньше работы
  try{ scene.add(L1(bakeStatic(stat))); }catch(e){ report('bake',String(e&&e.message||e)); scene.add(L1(stat)); }   // если склейка не удалась — ставим как есть
  const crew=[];
  // мастер ходит вдоль левой стены туда и обратно (0,7 м/с — под шаг анимации, чтобы ноги не «скользили»)
  if(m1){ const w=makeWorker(m1,fit,shirt); scene.add(L1(w.root)); let z=-6.5, dir=1, head=0;
    crew.push(dt=>{ w.update(dt); z+=dir*.7*dt; if(z>5){ z=5; dir=-1; } if(z<-8.5){ z=-8.5; dir=1; } head+=((dir>0?0:Math.PI)-head)*Math.min(1,dt*4); w.root.position.set(-9.5,0,z); w.root.rotation.y=head; }); }
  // два мастера у машины: подходят с боков и берутся за работу — один присел у переднего колеса, второй протирает капот
  const spots=[[m2,'squat',1.45,1.0,-H,3.4],[m3,'bend',-1.35,1.9,H,-3.4]], team=[];
  spots.forEach(([g,pose,x,z,ry,x0])=>{ if(!g) return; const w=makeWorker(g,fit,shirt); w.root.rotation.y=ry; w.root.position.set(x0,0,z); w.root.visible=false; scene.add(L1(w.root));
    team.push({w,pose,x,x0,z,go:false}); });
  let onReady=null;
  crew.push(dt=>{ team.forEach(m=>{ if(!m.go) return; m.w.update(dt); if(m.w.mode!=='walk') return;
    const d=m.x-m.w.root.position.x, step=Math.sign(d)*1.1*dt; if(Math.abs(d)>Math.abs(step)) m.w.root.position.x+=step; else { m.w.root.position.x=m.x; m.w.mode=m.pose; } });
    if(onReady&&team.length&&team.every(m=>m.w.mode!=='walk')){ const f=onReady; onReady=null; f(); } });
  return {tick:dt=>crew.forEach(f=>f(dt)),
    // позвать мастеров к машине; walkIn=false — сразу поставить их за работу (без въезда машины)
    callIn(walkIn,ready){ team.forEach(m=>{ m.go=true; m.w.root.visible=true; m.w.speed(1.6); if(!walkIn){ m.w.root.position.x=m.x; m.w.mode=m.pose; } }); onReady=team.length?ready:null; if(!team.length) ready?.(); }};
}

// Новогодний наряд для Мустанга: гирлянды, повторяющие форму кузова, подарочный бант на крыше и мягкий снег.
// Появляется синхронно с волной преображения (U.uWipe) от носа к корме.
function buildNewYearOutfit(car,size,paint,U,scene,renderer){
  car.updateMatrixWorld(true);
  const meshes=[];
  car.traverse(o=>{ if(o.isMesh&&o.visible&&(Array.isArray(o.material)?o.material.includes(paint):o.material===paint)) meshes.push(o); });
  const group=new THREE.Group();
  if(!meshes.length) return {group,update(){}};
  const rc=new THREE.Raycaster(), nMat=new THREE.Matrix3(), tmpN=new THREE.Vector3();
  const cast=(orig,dir,off=.015,minDot=.2)=>{
    rc.set(orig,dir); const hits=rc.intersectObjects(meshes,false); if(!hits.length) return null;
    const h=hits[0]; tmpN.copy(h.face?h.face.normal:dir.clone().negate());
    nMat.getNormalMatrix(h.object.matrixWorld); tmpN.applyMatrix3(nMat).normalize();
    if(tmpN.dot(dir)>0) tmpN.negate();
    if(-tmpN.dot(dir)<minDot) return null;
    return {p:h.point.clone().addScaledVector(tmpN,off),n:tmpN.clone()};
  };
  // Разбиваем цепочку точек на непрерывные отрезки (чтобы гирлянда не перекидывалась через лобовое и заднее стекло)
  const segs=[];
  const trace=(samples,maxGap=.30)=>{
    let cur=[];
    for(const s of samples){
      if(s&&(!cur.length||cur[cur.length-1].p.distanceTo(s.p)<=maxGap)) cur.push(s);
      else { if(cur.length>=3) segs.push(cur); cur=s?[s]:[]; }
    }
    if(cur.length>=3) segs.push(cur);
  };
  const halfL=LEN*.5, halfW=size.x*.5, H=size.y;
  const dirDown=new THREE.Vector3(0,-1,0), dirFwd=new THREE.Vector3(0,0,-1), dirBack=new THREE.Vector3(0,0,1);
  // 1. 4 волнистые нити сверху вдоль капота, крыши и багажника
  [-.56,-.21,.21,.56].forEach((xb,idx)=>{
    const pts=[];
    for(let z=halfL-.08;z>=-halfL+.08;z-=.09){
      const x=xb+.06*Math.sin(z*3.6+idx*1.5);
      const hit=cast(new THREE.Vector3(x,H+1.5,z),dirDown,.014,.28);
      pts.push(hit&&hit.p.y>H*.36?hit:null);
    }
    trace(pts,.28);
  });
  // 2. Боковые гирлянды (верхняя волна по борту и нижняя линия у порогов — красиво отражаются в полу)
  [-1,1].forEach(side=>{
    const dir=new THREE.Vector3(-side,0,0), ox=side*(halfW+1.5);
    const upper=[], lower=[];
    for(let z=halfL-.18;z>=-halfL+.18;z-=.09){
      const yu=H*(.49+.065*Math.abs(Math.sin(z*2.5)));
      const hu=cast(new THREE.Vector3(ox,yu,z),dir,.014,.25);
      upper.push(hu&&Math.abs(hu.p.x)>halfW*.52?hu:null);
      const yl=H*(.23+.03*Math.sin(z*4.2+side));
      const hl=cast(new THREE.Vector3(ox,yl,z),dir,.014,.25);
      lower.push(hl&&Math.abs(hl.p.x)>halfW*.58?hl:null);
    }
    trace(upper,.32); trace(lower,.32);
  });
  // 3. Передний и задний бампер
  { const front=[], rear=[];
    for(let x=-halfW*.84;x<=halfW*.84;x+=.08){
      const hf=cast(new THREE.Vector3(x,H*(.37+.035*Math.cos(x*4.8)),halfL+1.4),dirFwd,.014,.22);
      front.push(hf&&hf.p.z>halfL*.6?hf:null);
      const hr=cast(new THREE.Vector3(x,H*(.48+.035*Math.cos(x*4.8)),-halfL-1.4),dirBack,.014,.22);
      rear.push(hr&&hr.p.z<-halfL*.6?hr:null);
    }
    trace(front,.26); trace(rear,.26);
  }
  // Провод гирлянды: склеиваем все трубки в один draw call, проявляем синхронно с U.uWipe
  const tubes=[], bulbs=[];
  const palette=[new THREE.Color('#FFE26A'),new THREE.Color('#FF2838'),new THREE.Color('#1EE870'),new THREE.Color('#38BFFF'),new THREE.Color('#FFF5D6')];
  const stepBulb=small?.145:.155, wireR=small?.011:.007;
  segs.forEach((seg,si)=>{
    const curve=new THREE.CatmullRomCurve3(seg.map(s=>s.p));
    const len=curve.getLength(); if(len<.12) return;
    const g=new THREE.TubeGeometry(curve,Math.max(8,Math.round(len*14)),wireR,5,false);
    g.deleteAttribute('uv'); tubes.push(g);
    const n=Math.max(2,Math.floor(len/stepBulb));
    for(let i=0;i<=n;i++){
      const u=i/n, p=curve.getPoint(u);
      const k=Math.min(seg.length-1,Math.round(u*(seg.length-1)));
      const pos=p.clone().addScaledVector(seg[k].n,small?.014:.009);
      bulbs.push({pos,t:(halfL-pos.z)/LEN,col:palette[(bulbs.length+si)%palette.length],ph:bulbs.length*2.39996});
    }
  });
  if(tubes.length){
    const wireGeo=mergeGeometries(tubes,false);
    const wireMat=new THREE.MeshStandardMaterial({color:0x144d26,roughness:.55,metalness:.1});
    wireMat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,{uWipe:U.uWipe,uLen:U.uLen});
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uLen; varying float vNyT;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNyT=(uLen*.5-position.z)/uLen;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vNyT; uniform float uWipe;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vNyT>uWipe) discard;');
    };
    group.add(new THREE.Mesh(wireGeo,wireMat));
  }
  const uPR={value:renderer?renderer.getPixelRatio():1};
  // Светящиеся лампочки (InstancedMesh) + мягкие ореолы свечения (Points ShaderMaterial)
  const N=bulbs.length;
  const bulbMesh=N?new THREE.InstancedMesh(new THREE.SphereGeometry(small?.026:.017,7,6),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),N):null;
  const m4=new THREE.Matrix4(), qId=new THREE.Quaternion(), sVec=new THREE.Vector3(), bCol=new THREE.Color();
  const hPos=new Float32Array(N*3), hCol=new Float32Array(N*3), hT=new Float32Array(N), hPh=new Float32Array(N);
  for(let i=0;i<N;i++){
    const b=bulbs[i];
    hPos[i*3]=b.pos.x; hPos[i*3+1]=b.pos.y; hPos[i*3+2]=b.pos.z;
    hCol[i*3]=b.col.r; hCol[i*3+1]=b.col.g; hCol[i*3+2]=b.col.b;
    hT[i]=b.t; hPh[i]=b.ph;
    m4.compose(b.pos,qId,sVec.setScalar(0)); bulbMesh.setMatrixAt(i,m4); bulbMesh.setColorAt(i,b.col);
  }
  if(bulbMesh){ bulbMesh.instanceMatrix.needsUpdate=true; bulbMesh.instanceColor.needsUpdate=true; bulbMesh.frustumCulled=false; group.add(bulbMesh); }
  if(N){
    const hg=new THREE.BufferGeometry();
    hg.setAttribute('position',new THREE.BufferAttribute(hPos,3));
    hg.setAttribute('aCol',new THREE.BufferAttribute(hCol,3));
    hg.setAttribute('aT',new THREE.BufferAttribute(hT,1));
    hg.setAttribute('aPh',new THREE.BufferAttribute(hPh,1));
    const hm=new THREE.ShaderMaterial({
      uniforms:{uWipe:U.uWipe,uTime:U.uTime,uScale:{value:small?36:30},uPR},
      vertexShader:`attribute vec3 aCol; attribute float aT,aPh; uniform float uWipe,uTime,uScale,uPR; varying vec3 vCol; varying float vA;
        void main(){
          float rev=smoothstep(uWipe+.008,uWipe-.035,aT);
          float flash=exp(-pow((uWipe-aT)/.045,2.))*step(-.02,uWipe);
          float tw=.76+.24*sin(uTime*3.6+aPh);
          vCol=mix(aCol,vec3(1.,.96,.85),flash*.55);
          vA=rev*(.92*tw+flash*.7);
          vec4 mv=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=min(128.,uScale*uPR*(1.+.7*flash)*tw*rev*(6.2/max(1.,-mv.z)));
        }`,
      fragmentShader:`varying vec3 vCol; varying float vA;
        void main(){
          if(vA<.01) discard;
          float d=length(gl_PointCoord-.5)*2.;
          if(d>1.) discard;
          float g=exp(-d*d*3.8);
          float core=exp(-d*d*15.);
          vec3 col=mix(vCol,vec3(1.),core*.7);
          gl_FragColor=vec4(col*1.45,g*vA);
        }`,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
    });
    const halos=new THREE.Points(hg,hm); halos.frustumCulled=false; group.add(halos);
  }
  // Подарочный новогодний бант на крыше Мустанга
  const bow=new THREE.Group(), bowBase=small?1.24:1.05;
  const roofHit=cast(new THREE.Vector3(0,H+1.5,-.16),dirDown,.008,.5);
  const bowPos=roofHit?roofHit.p:new THREE.Vector3(0,H+.01,-.16);
  const bowT=(halfL-bowPos.z)/LEN;
  const redMat=new THREE.MeshPhysicalMaterial({color:0xc81424,roughness:.28,metalness:.14,clearcoat:.5,clearcoatRoughness:.25});
  const goldMat=new THREE.MeshStandardMaterial({color:0xf5c21b,roughness:.25,metalness:.75});
  const loopGeo=new THREE.TorusGeometry(.16,.042,10,28);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4;
    const l=new THREE.Mesh(loopGeo,redMat);
    l.scale.set(1.25,.55,1.0); l.rotation.set(Math.PI*.36,0,0);
    const p=new THREE.Group(); p.rotation.y=a; l.position.set(0,.07,.16); p.add(l); bow.add(p);
  }
  const innerGeo=new THREE.TorusGeometry(.095,.022,8,20);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const l=new THREE.Mesh(innerGeo,goldMat);
    l.scale.set(1.15,.55,1.0); l.rotation.set(Math.PI*.32,0,0);
    const p=new THREE.Group(); p.rotation.y=a; l.position.set(0,.055,.10); p.add(l); bow.add(p);
  }
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.075,14,12),redMat); knot.scale.set(1,.72,1); knot.position.y=.055; bow.add(knot);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.072,.014,8,20),goldMat); ring.rotation.x=Math.PI/2; ring.position.y=.042; bow.add(ring);
  // Две ленты от банта назад по крыше
  [-1,1].forEach(s=>{
    const c=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.03,0),new THREE.Vector3(s*.14,.025,-.22),new THREE.Vector3(s*.26,.005,-.48),new THREE.Vector3(s*.33,-.02,-.72)]);
    const g=new THREE.TubeGeometry(c,14,.028,6,false); g.scale(1,.22,1); bow.add(new THREE.Mesh(g,redMat));
  });
  bow.position.copy(bowPos); bow.scale.setScalar(0); group.add(bow);
  // Тёплый праздничный свет над кузовом
  const glowLight=new THREE.PointLight(0xffd27a,0,8.5,1.4); glowLight.position.set(0,H+.45,.15); group.add(glowLight);
  // Лёгкий падающий снег в боксе (слой 1 — камера видит, в зеркальном полу не дублируется)
  const snCount=small?130:170, snPos=new Float32Array(snCount*3), snSeed=new Float32Array(snCount*3);
  for(let i=0;i<snCount;i++){
    snPos[i*3]=(Math.random()-.5)*8.4; snPos[i*3+1]=Math.random()*4.5+.15; snPos[i*3+2]=(Math.random()-.5)*8.8;
    snSeed[i*3]=.35+Math.random()*.45; snSeed[i*3+1]=Math.random()*Math.PI*2; snSeed[i*3+2]=.7+Math.random()*.9;
  }
  const snGeo=new THREE.BufferGeometry(); snGeo.setAttribute('position',new THREE.BufferAttribute(snPos,3)); snGeo.setAttribute('aSeed',new THREE.BufferAttribute(snSeed,3));
  const snAlpha={value:0};
  const snMat=new THREE.ShaderMaterial({
    uniforms:{uTime:U.uTime,uAlpha:snAlpha,uSize:{value:small?15:14},uPR},
    vertexShader:`attribute vec3 aSeed; uniform float uTime,uSize,uPR; varying float vF;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-uTime*aSeed.x,4.5)+.15;
        p.x+=sin(uTime*.8+aSeed.y)*.22;
        p.z+=cos(uTime*.65+aSeed.y)*.18;
        vF=smoothstep(.15,.6,p.y)*smoothstep(4.65,3.9,p.y);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=min(64.,uSize*uPR*aSeed.z*(6.5/max(1.5,-mv.z)));
      }`,
    fragmentShader:`uniform float uAlpha; varying float vF;
      void main(){
        float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
        float a=exp(-d*d*4.2)*vF*uAlpha;
        if(a<.01) discard;
        gl_FragColor=vec4(.94,.97,1.,a);
      }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
  });
  const snow=new THREE.Points(snGeo,snMat); snow.layers.set(1); snow.frustumCulled=false; scene.add(snow);
  const update=(dt,wipe)=>{
    if(renderer) uPR.value=renderer.getPixelRatio();
    const tNow=U.uTime.value;
    const prog=Math.max(0,Math.min(1,(wipe+.02)/1.02));
    glowLight.intensity=prog*((small?3.2:2.2)+.22*Math.sin(tNow*3.1));
    snAlpha.value=prog*(small?.9:.78);
    // Бант пружинисто появляется, когда волна доходит до крыши
    const bk=Math.max(0,Math.min(1,(wipe-bowT+.02)/.14));
    const bs=bk<=0?0:bk>=1?1:1+Math.pow(2,-8*bk)*Math.sin((bk*4.5-.75)*Math.PI)*.32;
    bow.scale.setScalar(Math.max(0,bs*bowBase));
    if(bulbMesh){
      for(let i=0;i<N;i++){
        const b=bulbs[i], d=wipe-b.t;
        if(d<=0){ sVec.setScalar(0); }
        else {
          const pop=d<.07?Math.min(1.35,(d/.07)*1.35):1+Math.max(0,(.14-d)/.07)*.35;
          const tw=.86+.2*Math.sin(tNow*3.6+b.ph);
          sVec.setScalar(pop*tw);
          bCol.copy(b.col).multiplyScalar(1.45+.45*Math.sin(tNow*3.6+b.ph));
          bulbMesh.setColorAt(i,bCol);
        }
        m4.compose(b.pos,qId,sVec); bulbMesh.setMatrixAt(i,m4);
      }
      bulbMesh.instanceMatrix.needsUpdate=true;
      if(bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate=true;
    }
  };
  return {group,update};
}

async function initHero(){
  const canvas=$('heroCanvas'); if(!canvas) return;
  const renderer=makeRenderer(canvas);
  renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0x0b0b0c);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const logoTex=await new THREE.TextureLoader().loadAsync('logo.webp'); logoTex.colorSpace=THREE.SRGBColorSpace;
  scene.environment=pmrem.fromScene((()=>{ const s=new THREE.Scene(); s.add(buildBay(true,-.75,null)); return s; })(),0,.1,60).texture;
  scene.add(buildBay(false,0,logoTex));
  // глянцевый наливной пол: зеркало + полупрозрачное покрытие сверху
  if(!small){ const mir=new Reflector(new THREE.PlaneGeometry(22,24),{textureWidth:512,textureHeight:512,color:0x8a8a8a}); mir.rotation.x=-Math.PI/2; mir.position.y=.001; scene.add(mir); }
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(22,24),new THREE.MeshStandardMaterial({color:0x17171a,roughness:.32,metalness:.1,transparent:!small,opacity:small?1:.78}));
  floor.rotation.x=-Math.PI/2; floor.position.y=.004; scene.add(floor);
  const key=new THREE.DirectionalLight(0xffffff,1.2); key.position.set(2,6,3); scene.add(key); scene.add(new THREE.HemisphereLight(0xffffff,0x222226,.35));
  const shc=document.createElement('canvas'); shc.width=shc.height=128; const sx=shc.getContext('2d'), gr=sx.createRadialGradient(64,64,4,64,64,64);
  gr.addColorStop(0,'rgba(0,0,0,.9)'); gr.addColorStop(.65,'rgba(0,0,0,.4)'); gr.addColorStop(1,'rgba(0,0,0,0)'); sx.fillStyle=gr; sx.fillRect(0,0,128,128);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.6,5.8),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shc),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2; shadow.position.y=.008; scene.add(shadow);
  const camera=new THREE.PerspectiveCamera(small?40:30,1,.05,80); camera.layers.enable(1);   // слой 1 — обстановка и мастера
  const cam=orbit(canvas,camera,{az:.95,pol:small?1.2:1.3,dist:small?8.2:10,target:new THREE.Vector3(0,small?.6:.7,0),polMin:.95,polMax:1.45,auto:true,speed:.12});
  // сдвиг кадра: машина крутится вокруг своего центра, но стоит в правой части экрана, не под текстом
  const resize=()=>{ const r=canvas.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height;
    if(r.width>760) camera.setViewOffset(r.width,r.height,-r.width*.22,0,r.width,r.height); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize();
  const U=makeUniforms(), paint=makePaint(U,'#F5C21B');
  const tune=adaptive(renderer,resize);
  let arrive=null, bay=null, ny=null, shown=false;   // въезд машины в бокс, обстановка и новогодний наряд
  // Обстановку (стеллажи, мастера — ~1,2 МБ) качаем только после машины, чтобы машина приехала быстрее.
  // На телефонах обстановку не грузим вовсе: меньше трафика и нагрузки на видеокарту.
  let carOk; const carDone=new Promise(r=>carOk=r);
  const bayP=small?Promise.resolve(null):carDone.then(()=>furnishBay(scene)).then(b=>{ bay=b; return b; }).catch(e=>{ report('bay',String(e&&e.message||e)); return null; });
  // Пока машина не загрузилась, сцену не рисуем — посетитель видит фото-заставку (фон холста), видеокарта отдыхает.
  runWhenVisible(canvas,dt=>{ if(!shown) return; U.uTime.value+=dt; arrive?.(dt); ny?.update(dt,U.uWipe.value); bay?.tick(dt); cam.update(dt); renderer.render(scene,camera); tune(dt); });
  // Если 3D не загрузилось (нет WebAssembly — например, режим блокировки Safari, слабое устройство, обрыв сети) — показываем картинку
  const fallback=why=>{ report('hero',why); $('heroLoad').hidden=true; canvas.style.display='none';
    const img=new Image(); img.className='hero-fallback'; img.alt='Ford Mustang в жёлтой плёнке в боксе автостудии «Мустанг»'; img.src=small?'hero-fallback-m.webp':'hero-fallback.webp'; canvas.after(img); $('heroColors').hidden=true; document.querySelector('.hero-stats .drag')?.setAttribute('hidden',''); };
  if(typeof WebAssembly!=='object'){ fallback('no-wasm'); return; }
  try{ const {car,size,roll}=await Promise.race([buildCar('mustang',U,paint),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout 25s')),25000))]);
    const holder=new THREE.Group(); holder.add(car); scene.add(holder);
    ny=buildNewYearOutfit(car,size,paint,U,scene,renderer); holder.add(ny.group);
    $('heroLoad').hidden=true; shown=true; carOk();
    let wipeGo=reduce;   // волна преображения ждёт, пока мастера подойдут к машине (при «уменьшении движения» — всё сразу на месте)
    bayP.then(b=>{ if(wipeGo) b?.callIn(false); });
    // Машина заезжает из глубины бокса и мягко тормозит, чуть кивнув носом (перед машины — +z)
    // Затем по кузову от носа к корме проходит светящаяся линия — за ней машина становится чистой, глянцевой и в новогодних гирляндах.
    if(reduce){ U.uWipe.value=1.05; ny.update(0,1.05); }
    else { const D=9.5, T=2.6, PAUSE=.35, WIPE=2.6;   // D — откуда стартует (задняя стена бокса на -12)
      let t=0, w=-PAUSE/WIPE, waitT=0; holder.position.z=shadow.position.z=-D; U.uWorn.value=1; U.uWipe.value=-.05; U.uCarZ.value=-D;
      arrive=dt=>{
        if(t<1){ t=Math.min(1,t+dt/T); const e=1-Math.pow(1-t,3), z=-D*(1-e);
          roll(z-holder.position.z); holder.position.z=shadow.position.z=U.uCarZ.value=z; holder.rotation.x=.028*Math.sin(Math.PI*Math.pow(t,1.6));
          if(t>=1){ holder.rotation.x=0; waitT=0; if(bay) bay.callIn(true,()=>{ wipeGo=true; }); else wipeGo=true; } return; }
        if(!wipeGo){ waitT+=dt; if(waitT>5) wipeGo=true; return; }   // мастера не загрузились — не ждём дольше 5 с
        w=Math.min(1,w+dt/WIPE); const k=Math.max(0,w), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
        U.uWipe.value=-.05+1.1*e;
        if(w>=1){ U.uWorn.value=0; U.uWipe.value=1.05; arrive=null; } }; } }
  catch(e){ fallback(String(e&&e.message||e)); return; }
  // быстрые цвета прямо на главном экране
  $('heroColors').addEventListener('click',e=>{ const b=e.target.closest('button[data-c]'); if(!b) return;
    document.querySelectorAll('#heroColors button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    paint.color.set(b.dataset.c); Object.assign(paint,FIN[b.dataset.f]); paint.needsUpdate=true; $('heroFilm').textContent=b.title; });
}

/* ============ ВИТРИНА: оранжевый Porsche 911 в тёмной студии ============ */
async function initReel(){
  const canvas=$('reelCanvas'); if(!canvas) return;
  const renderer=makeRenderer(canvas); renderer.toneMappingExposure=1.1;
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0x050506); scene.fog=new THREE.Fog(0x050506,8,16);
  const pmrem=new THREE.PMREMGenerator(renderer); scene.environment=studioEnv(pmrem); scene.environmentIntensity=.8;
  // глянцевый чёрный пол с отражением
  if(!small){ const mir=new Reflector(new THREE.CircleGeometry(20,64),{textureWidth:512,textureHeight:512,color:0x3a3a3a}); mir.rotation.x=-Math.PI/2; mir.position.y=.001; scene.add(mir); }
  const floor=new THREE.Mesh(new THREE.CircleGeometry(20,64),new THREE.MeshStandardMaterial({color:0x060607,roughness:small?.9:.4,metalness:0,envMapIntensity:.15,transparent:!small,opacity:small?1:.86}));
  floor.rotation.x=-Math.PI/2; floor.position.y=.004; scene.add(floor);
  // световое кольцо на полу вокруг машины — фирменный жёлтый
  const ring=new THREE.Mesh(new THREE.RingGeometry(3.2,3.23,160),new THREE.MeshBasicMaterial({color:new THREE.Color('#F5C21B').multiplyScalar(.9),toneMapped:false,transparent:true,opacity:.7}));
  ring.rotation.x=-Math.PI/2; ring.position.y=.01; scene.add(ring);
  const key=new THREE.SpotLight(0xffffff,60,30,.5,.6); key.position.set(0,7,2); scene.add(key);
  const rim=new THREE.DirectionalLight(0xffe2b0,.9); rim.position.set(-4,2,-5); scene.add(rim);
  const camera=new THREE.PerspectiveCamera(small?38:26,1,.05,80);
  const cam=orbit(canvas,camera,{az:.6,pol:1.38,dist:small?9.4:9.2,target:new THREE.Vector3(0,small?.5:-.15,0),polMin:1.15,polMax:1.48,auto:true,speed:.09});
  const resize=()=>{ const r=canvas.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize();
  const tune=adaptive(renderer,resize);
  runWhenVisible(canvas,dt=>{ cam.update(dt); renderer.render(scene,camera); tune(dt); });
  const U=makeUniforms(), paint=makePaint(U,'#E8590C'); Object.assign(paint,FIN.gloss);
  try{ const {car}=await buildCar('p911',U,paint); scene.add(car); }catch(e){}
}

/* ============ ПРИМЕРКА ============ */
function studioEnv(pmrem){
  const s=new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(40,16,40),new THREE.MeshBasicMaterial({color:0x101012,side:THREE.BackSide})));
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0x1a1a1d})); fl.rotation.x=-Math.PI/2; fl.position.y=-7.9; s.add(fl);
  const strip=(w,h,pos,rot,col,k)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide,toneMapped:false})); m.position.set(...pos); m.rotation.set(...rot); s.add(m); };
  strip(3,26,[-4,7.9,0],[Math.PI/2,0,0],'#fff',7); strip(3,26,[4,7.9,0],[Math.PI/2,0,0],'#fff',7);
  strip(28,1.4,[-19.9,4,0],[0,Math.PI/2,0],'#fff',5); strip(28,1.4,[19.9,4,0],[0,-Math.PI/2,0],'#fff',5);
  strip(28,.8,[-19.9,1.2,0],[0,Math.PI/2,0],'#fff',2.5); strip(28,.8,[19.9,1.2,0],[0,-Math.PI/2,0],'#fff',2.5);
  strip(22,1.2,[0,4.5,-19.9],[0,0,0],'#fff',3); strip(22,1.2,[0,4.5,19.9],[0,Math.PI,0],'#fff',3);
  strip(30,.35,[0,-2,-19.9],[0,0,0],'#F5C21B',6); strip(30,.35,[0,-2,19.9],[0,Math.PI,0],'#F5C21B',6);
  return pmrem.fromScene(s,0).texture;
}
async function initTryon(){
  const canvas=$('tryCanvas'); if(!canvas) return;
  window.mgGoal?.('tryon_open');   // цель Метрики: посетитель дошёл до 3D-примерки и она запустилась
  const renderer=makeRenderer(canvas), scene=new THREE.Scene(), pmrem=new THREE.PMREMGenerator(renderer);
  scene.environment=studioEnv(pmrem); scene.add(new THREE.HemisphereLight(0xffffff,0x202024,.35));
  const key=new THREE.DirectionalLight(0xffffff,1.4); key.position.set(3,6,4); scene.add(key);
  const shc=document.createElement('canvas'); shc.width=shc.height=128; const sx=shc.getContext('2d'), gr=sx.createRadialGradient(64,64,4,64,64,64);
  gr.addColorStop(0,'rgba(0,0,0,.85)'); gr.addColorStop(.6,'rgba(0,0,0,.35)'); gr.addColorStop(1,'rgba(0,0,0,0)'); sx.fillStyle=gr; sx.fillRect(0,0,128,128);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.7,6.4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shc),transparent:true,depthWrite:false})); shadow.rotation.x=-Math.PI/2; shadow.position.y=.002; scene.add(shadow);
  const camera=new THREE.PerspectiveCamera(32,1,.05,100);
  const cam=orbit(canvas,camera,{az:.72,pol:1.3,dist:6.3,target:new THREE.Vector3(0,.62,0),polMin:.25,polMax:1.5,auto:true,speed:.15});
  const resize=()=>{ const r=canvas.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize();
  const tune=adaptive(renderer,resize);
  runWhenVisible(canvas,dt=>{ cam.update(dt); renderer.render(scene,camera); tune(dt); });
  const CAMS={front:[.72,1.3],side:[Math.PI/2,1.38],rear:[Math.PI+.72,1.3],top:[.35,.3]};
  const setCam=k=>{ cam.set(CAMS[k][0]+Math.round((cam.taz-CAMS[k][0])/(Math.PI*2))*Math.PI*2,CAMS[k][1]); document.querySelectorAll('.cams button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cam===k)); };
  document.querySelector('.cams').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) setCam(b.dataset.cam); });

  const U=makeUniforms(), paint=makePaint(U,'#F5C21B');
  const st={mode:'wrap',color:'#F5C21B',name:'Жёлтый «Мустанг»',fin:'gloss',src:'vinyl',az:null,flip:null,ppf:AZ_PPF[0],ws:null,zone:'all',top2:{color:'#0E0E10',fin:'gloss',name:'Чёрный глянец'},twoT:'top',pack:'anti',base:BASES[2],brand:'Ford',model:'Mustang',cls:2,key:null,other:false};
  const tint={rear:null,front:null,ws:null};
  let series=SERIES[0];
  let car=null, seq=0;
  async function show(k){ const my=++seq; $('tryLoad').hidden=false;
    let res; try{ res=await buildCar(k,U,paint) }catch(e){ $('tryLoad').textContent='Модель не загрузилась — обновите страницу.'; return }
    if(my!==seq) return; if(car) scene.remove(car); car=res.car; scene.add(car); $('tryLoad').hidden=true;
    const cr=res.cfg.credit; $('tryCredit').innerHTML=`3D-модель «${res.cfg.name}»: ${cr.a}, <a href="${cr.u}" target="_blank" rel="noopener">${cr.l}</a>, материалы изменены.`;
    apply(); applyTint(); }
  const nameOf=k=>{ const c=CARS3D.find(c=>c[3]===k); return c?c[0]+' '+c[1]:k; };
  function load(k){ if(k!==st.key||!car){ st.key=k; show(k); } else estimate(); }
  function pickListed(){ const c=CARS3D.find(c=>c[3]===$('car3d').value);
    Object.assign(st,{brand:c[0],model:c[1],cls:c[2],other:false}); $('otherCar').hidden=true; $('noCar').setAttribute('aria-expanded','false');
    $('stModel').textContent=c[0]+' '+c[1]; $('similar').textContent='';
    $('carinfo').innerHTML=`<span>Кузов для расчёта: <b>${CLS[c[2]-1]}</b></span>`; load(c[3]); }
  function pickOther(){ const body=$('otherCar').querySelector('[data-body][aria-pressed="true"]').dataset.body, size=+$('otherCar').querySelector('[data-size][aria-pressed="true"]').dataset.size;
    const k=BODY[body][1][size], bc={sedan:1,coupe:1,cross:2,suv:3}[body]; Object.assign(st,{brand:'',model:'',cls:bc,other:true,otherLabel:`${BODY[body][0].toLowerCase()}, ${SIZE[size].toLowerCase()}`});
    $('stModel').textContent=`Ваша машина: ${st.otherLabel}`; $('similar').textContent=`Своей 3D-модели нет — показываем похожий кузов: ${nameOf(k)}.`;
    $('carinfo').innerHTML=`<span>Кузов для расчёта: <b>${CLS[bc-1]}</b></span>`; load(k); }
  await registry();
  const brands=[...new Set(CARS3D.map(c=>c[0]))];
  $('car3d').innerHTML=brands.map(b=>`<optgroup label="${b}">${CARS3D.filter(c=>c[0]===b).map(c=>`<option value="${c[3]}">${b} ${c[1]}</option>`).join('')}</optgroup>`).join('');
  $('car3d').value='mustang'; $('car3d').onchange=pickListed;
  $('otherCar').innerHTML=`<p class="fin-name">Тип кузова</p><div class="opts">${Object.entries(BODY).map(([k,v],i)=>`<button type="button" data-body="${k}" aria-pressed="${i===1}">${v[0]}</button>`).join('')}</div>
    <p class="fin-name" style="margin-top:10px">Размер</p><div class="opts">${SIZE.map((n,i)=>`<button type="button" data-size="${i}" aria-pressed="${i===1}">${n}</button>`).join('')}</div>`;
  $('otherCar').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const attr=b.dataset.body?'data-body':'data-size';
    $('otherCar').querySelectorAll(`[${attr}]`).forEach(x=>x.setAttribute('aria-pressed',x===b)); pickOther(); });
  $('noCar').onclick=()=>{ const open=$('otherCar').hidden; $('otherCar').hidden=!open; $('noCar').setAttribute('aria-expanded',String(open)); if(open) pickOther(); else pickListed(); };

  function apply(){
    const w=st.mode==='wrap', z=w?st.zone:'all', base={color:st.base[1],fin:'gloss'}, prim={color:st.color,fin:st.fin};
    // зоны оклейки: низ — кузов до линии окон, верх — крыша и стойки
    const body=z==='top'?base:prim, top=z==='top'?prim:z==='bottom'?base:z==='two'?st.top2:null;
    const col=w?body.color:st.base[1], fin=w?body.fin:'gloss';
    paint.color.set(col); Object.assign(paint,FIN[fin]);
    U.uTT.value=top?1:0; if(top){ U.uTop.value.set(top.color); const F=FIN[top.fin]; U.uTopR.value=F.roughness; U.uTopM.value=F.metalness; U.uTopCC.value=F.clearcoat; if(!paint.clearcoat) paint.clearcoat=.001; }
    paint.needsUpdate=true;
    U.uFlipOn.value=w&&st.flip&&z!=='top'?1:0; if(w&&st.flip){ U.uFlip.value.set(st.flip.h2); U.uFS.value=st.flip.fs; U.uFE.value=st.flip.fe; }
    const pf=st.ppf.fin; U.uPpfOn.value=pf==='gloss'?0:1; U.uPpfR.value=pf==='matte'?.85:.5; U.uPpfCC.value=pf==='matte'?0:.3;
    const p=PACKS.find(p=>p[0]===st.pack); U.uMode.value=st.mode==='ppf'?p[3]:0;
    const pn=st.az?`Азбука ${st.az.n} · ${st.az.a}`:`${st.name} · ${FIN_LABEL[st.fin]}`;
    $('stFilm').textContent=w?({all:pn,top:`Верх: ${pn}`,bottom:`Низ: ${pn}`,two:`Верх: ${st.top2.name} · низ: ${pn}`}[z]):`${st.ppf.n} · «${p[1]}» · цвет машины ${st.base[0].toLowerCase()}`;
    $('stChip').textContent=w?(st.az?'Цветной полиуретан':'Цветной винил'):'Защитная плёнка'; estimate(); }
  function estimate(){ const i=st.cls-1; let sum=0, parts=[];
    if(st.mode==='wrap'){ const full=st.az?PRICE.ppf.full[i]:Math.round(PRICE.wrap[i]*(st.fin==='chrome'?1.35:1)/1000)*1000, mat=st.az?'цветным полиуретаном':'винилом';
      if(st.zone==='top'){ sum+=PRICE.top[i]; parts.push('оклейка верха (крыша и стойки)'); }
      else if(st.zone==='bottom'){ sum+=full-PRICE.top[i]; parts.push('оклейка низа '+mat); }
      else if(st.zone==='two'){ sum+=full; parts.push('двухцветная оклейка: верх и низ'); }
      else { sum+=full; parts.push('оклейка кузова '+mat); } }
    else { sum+=Math.round(PRICE.ppf[st.pack][i]*(st.ppf.fin==='gloss'?1:1.1)/1000)*1000; parts.push('PPF: '+PACKS.find(p=>p[0]===st.pack)[1].toLowerCase()); }
    if(st.mode==='ppf'&&st.ws){ sum+=22000; parts.push('бронь лобового'); }
    for(const z in tint){ if(tint[z]){ sum+=Math.max(TINT[z].price,TINT_X[tint[z].kind]||0); parts.push('тонировка: '+TINT[z].label.toLowerCase()); } }
    if(Object.values(tint).some(Boolean)) parts.push(series.name);
    $('estLabel').textContent=parts.join(' + '); $('estSum').textContent='от '+rub(sum); }
  // ---- цвет: каталог Азбуки и винил ----
  const wf={src:'az',f:'all',q:''};
  const grad=c=>c.h2?`linear-gradient(135deg,${c.h} 0%,${c.h} 36%,${c.h2} ${c.h3?'72%':'100%'}${c.h3?','+c.h3+' 100%':''})`:c.h;
  $('wrapPane').innerHTML=`<p class="fin-name">Что оклеиваем</p><div class="opts" id="wrapZone"><button type="button" data-z="all" aria-pressed="true">Весь кузов</button><button type="button" data-z="top" aria-pressed="false">Только верх</button><button type="button" data-z="bottom" aria-pressed="false">Только низ</button><button type="button" data-z="two" aria-pressed="false">Верх и низ разными</button></div>
    <div class="zonebar" id="zoneBar"></div>
    <div class="seg" id="wrapSrc" role="group" aria-label="Тип плёнки"><button type="button" data-src="az" aria-pressed="true">Азбука Плёнок<small>цветной полиуретан</small></button><button type="button" data-src="vinyl" aria-pressed="false">Винил<small>цветная плёнка</small></button></div>
    <div class="chips" id="wrapF"></div><input type="search" id="wrapQ" class="q" placeholder="Поиск: «синий», «хамелеон», AT2700" aria-label="Поиск цвета">
    <div class="sw" id="wrapSw"></div><div class="filmcard" id="wrapInfo"></div>`;
  function renderWrap(){
    const az=wf.src==='az', F=az?WRAP_F:[['all','Все'],...FILMS.map(g=>[g.fin,g.name])];
    if(!F.some(x=>x[0]===wf.f)) wf.f='all';
    $('wrapF').innerHTML=F.map(([k,n])=>`<button type="button" data-f="${k}" aria-pressed="${k===wf.f}">${n}</button>`).join('');
    $('wrapQ').hidden=!az;
    let html='';
    if(az){ const toks=wf.q.toLowerCase().split(/\s+/).filter(Boolean);
      const L=AZ_COLORS.filter(c=>(wf.f==='all'||(wf.f==='flip'?!!c.h2:c.f===wf.f))&&toks.every(t=>{ const hay=(c.n+' '+c.a).toLowerCase(); if(hay.includes(t)) return true;
        const k=Object.keys(RU_Q).find(k=>t.startsWith(k)||k.startsWith(t)&&t.length>2); return k?RU_Q[k].split(' ').some(e=>hay.includes(e))||(k.startsWith('хамел')||k.startsWith('перелив'))&&!!c.h2:false; }));
      html=L.map(c=>`<button type="button" class="${c.f}${c.h2?' flip':''}" style="background:${grad(c)}" data-a="${c.a}" aria-label="${c.n}, ${FIN_LABEL[c.f]}, артикул ${c.a}" title="${c.n} · ${c.a}" aria-pressed="${st.az&&st.az.a===c.a}"></button>`).join('')||'<p class="law">Ничего не нашли — попробуйте другое слово.</p>';
      $('wrapQ').placeholder=`Поиск по ${AZ_COLORS.length} цветам: «синий», AT2700`;
    } else html=FILMS.filter(g=>wf.f==='all'||g.fin===wf.f).map(g=>g.list.map(([n,c])=>`<button type="button" class="${g.fin==='chrome'?'metal':g.fin}" style="background:${c}" data-c="${c}" data-n="${n}" data-f="${g.fin}" aria-label="${n}, ${FIN_LABEL[g.fin]}" title="${n}" aria-pressed="${!st.az&&n===st.name&&g.fin===st.fin}"></button>`).join('')).join('');
    $('wrapSw').innerHTML=html; info(); }
  function info(){ const c=st.az;
    $('wrapInfo').innerHTML=c?`<b>${c.n}</b><span>Артикул ${c.a} · ${FIN_LABEL[c.f]} · полиуретан 195 мкм, самовосстанавливается</span>${c.h2?`<span class="flipnote"><i style="background:${c.h}"></i>→<i style="background:${c.h2}"></i>${c.h3?`→<i style="background:${c.h3}"></i>`:''} перелив — поверните машину</span>`:''}<span class="${c.st?'ok-s':'order'}">${c.st?'В наличии на складе в Казани':'Под заказ'}</span>`
      :`<b>${st.name}</b><span>Винил · ${FIN_LABEL[st.fin]} · меняет цвет, снимается без следа</span>`; }
  // зоны: верх — крыша и стойки над линией окон, низ — всё остальное
  function zoneBar(){ const z=st.zone, b=$('zoneBar'); b.classList.toggle('only',z==='all');
    const dot=c=>`<i style="background:${c}"></i>`;
    b.innerHTML=z==='two'?`<span>Цвет из палитры ниже — для:</span><div class="opts" id="twoT"><button type="button" data-t="top" aria-pressed="${st.twoT==='top'}">${dot(st.top2.color)}Верх</button><button type="button" data-t="bottom" aria-pressed="${st.twoT==='bottom'}">${dot(st.color)}Низ</button></div>`
      :z==='top'||z==='bottom'?`<span>${z==='top'?'Низ':'Верх'} остаётся в цвете машины:</span><div class="sw mini" id="zoneBase">${BASES.map(([n,c],i)=>`<button type="button" class="gloss" style="background:${c}" data-i="${i}" title="${n}" aria-label="${n}" aria-pressed="${st.base===BASES[i]}"></button>`).join('')}</div>`:'';
    b.insertAdjacentHTML('beforeend',`<button type="button" class="linkbtn" id="preset2">Готовый вариант: чёрный верх, светлый низ</button>`); }
  $('wrapZone').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; st.zone=b.dataset.z;
    $('wrapZone').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); zoneBar(); info(); apply(); if(st.zone!=='all') setCam('side'); });
  $('zoneBar').addEventListener('click',e=>{ const t=e.target.closest('[data-t]'), bs=e.target.closest('#zoneBase button');
    if(t){ st.twoT=t.dataset.t; zoneBar(); return; }
    if(bs){ st.base=BASES[+bs.dataset.i]; zoneBar(); apply(); return; }
    if(e.target.id==='preset2'){ Object.assign(st,{zone:'two',twoT:'bottom',az:null,flip:null,color:'#EDEDEA',name:'Белый',fin:'gloss',top2:{color:'#0E0E10',fin:'gloss',name:'Чёрный глянец'}});
      $('wrapZone').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.z==='two')); zoneBar(); renderWrap(); apply(); setCam('side'); } });
  zoneBar();
  $('wrapSrc').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; wf.src=b.dataset.src; $('wrapSrc').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); renderWrap(); });
  $('wrapF').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; wf.f=b.dataset.f; renderWrap(); });
  $('wrapQ').addEventListener('input',e=>{ wf.q=e.target.value; renderWrap(); });
  $('wrapSw').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    const pick=b.dataset.a?(c=>({color:c.h,name:c.n,fin:c.f,az:c}))(AZ_COLORS.find(x=>x.a===b.dataset.a)):{color:b.dataset.c,name:b.dataset.n,fin:b.dataset.f,az:null};
    if(st.zone==='two'&&st.twoT==='top'){ st.top2={color:pick.color,name:pick.az?pick.az.n:pick.name,fin:pick.fin==='chrome'?'chrome':pick.fin}; zoneBar(); }
    else if(pick.az){ const c=pick.az; Object.assign(st,{az:c,color:c.h,name:c.n,fin:c.f,flip:c.h2?c:null}); if(c.h2) cam.set(cam.taz+.9); }
    else Object.assign(st,{az:null,flip:null,color:pick.color,name:pick.name,fin:pick.fin}); if(st.zone==='two') zoneBar();
    $('wrapSw').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); info(); apply(); });
  { const y=AZ_COLORS.find(c=>/yellow/i.test(c.n))||AZ_COLORS[0]; Object.assign(st,{az:y,color:y.h,name:y.n,fin:y.f,flip:y.h2?y:null}); }
  renderWrap();
  $('ppfPane').innerHTML=`<p class="fin-name">Цвет вашей машины</p><div class="sw" id="bases">${BASES.map(([n,c],i)=>`<button type="button" class="gloss" style="background:${c}" data-i="${i}" aria-label="${n}" title="${n}" aria-pressed="${i===2}"></button>`).join('')}</div>
<p class="fin-name">Плёнка — «Азбука Плёнок»</p><select id="ppfFilm" aria-label="Плёнка PPF">${Object.entries(AZ_BRAND).map(([b,n])=>`<optgroup label="${n}">${AZ_PPF.filter(f=>f.b===b).map(f=>`<option value="${f.id}">${f.n}${f.fin!=='gloss'?' · '+FIN_LABEL[f.fin]:''}</option>`).join('')}</optgroup>`).join('')}</select>
<div class="spec" id="ppfSpec"></div>
<p class="fin-name">Пакет защиты — зона подсвечена жёлтой штриховкой</p><div class="packs">${PACKS.map(([k,n,d])=>`<label class="pack" for="p-${k}"><input type="radio" name="pack" id="p-${k}" value="${k}" ${k===st.pack?'checked':''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div>
<p class="fin-name" style="margin-top:14px">Бронирование лобового</p><div class="opts" id="wsFilm"><button type="button" data-id="" aria-pressed="true">Без</button>${AZ_WS.map(f=>`<button type="button" data-id="${f.id}" aria-pressed="false">${f.n}</button>`).join('')}</div><p class="law" id="wsNote" style="margin-top:8px"></p>`;
  const spec=()=>{ const f=st.ppf; $('ppfSpec').innerHTML=`<span><b>${f.th} мкм</b>толщина</span><span><b>${f.base==='Germany'?'Германия':'США'}</b>основа</span><span><b>${f.top||'—'}</b>топ</span><span><b>${f.w} лет</b>гарантия</span><p>${f.d}</p>`; };
  spec(); $('ppfFilm').onchange=e=>{ st.ppf=AZ_PPF.find(f=>f.id==e.target.value); spec(); apply(); };
  $('wsFilm').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; $('wsFilm').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    st.ws=b.dataset.id?AZ_WS.find(f=>f.id==b.dataset.id):null; $('wsNote').textContent=st.ws?st.ws.d:''; estimate(); });
  $('bases').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; document.querySelectorAll('#bases button').forEach(x=>x.setAttribute('aria-pressed',x===b)); st.base=BASES[+b.dataset.i]; apply(); });
  $('ppfPane').addEventListener('change',e=>{ if(e.target.name==='pack'){ st.pack=e.target.value; apply(); setCam('front'); } });
  const mode=m=>{ Object.entries({wrap:'tWrap',ppf:'tPpf',tint:'tTint'}).forEach(([k,id])=>$(id).setAttribute('aria-selected',k===m));
    $('wrapPane').hidden=m!=='wrap'; $('ppfPane').hidden=m!=='ppf'; $('tintPane').hidden=m!=='tint'; if(m!=='tint'){ st.mode=m; apply(); } else setCam('front'); };
  $('tWrap').onclick=()=>mode('wrap'); $('tPpf').onclick=()=>mode('ppf'); $('tTint').onclick=()=>mode('tint');
  TRY_API={mode}; if(pendingTab) mode(pendingTab);
  const dot=v=>v==null?'transparent':`rgba(10,12,14,${(1-v).toFixed(2)})`;
  $('tintPane').innerHTML=`<p class="fin-name">Плёнка</p><div class="opts series" id="series">${SERIES.map((x,i)=>`<button type="button" data-s="${x.k}" aria-pressed="${i===0}">${x.name}</button>`).join('')}</div><p class="law" id="seriesNote" style="margin:8px 0 16px">${SERIES[0].d}</p>`+Object.entries(TINT).map(([k,z])=>`<div class="tint-row" data-z="${k}"><div class="lab">${z.label}<span>${z.note}</span></div><div class="opts">${z.opts.map(([n,v,kind],i)=>`<button type="button" data-i="${i}" aria-pressed="${i===0}"><i style="background:${kind==='cham'?'linear-gradient(135deg,#6b4bb3,#2a8a8a)':dot(v)}"></i>${n}</button>`).join('')}</div></div>`).join('')+
    `<p class="warn" id="tintWarn" hidden></p><p class="law">Процент — сколько света пропускает плёнка. Итог со стеклом чуть темнее — замерим прибором при выдаче.</p>`;
  $('series').addEventListener('click',e=>{ const b=e.target.closest('button[data-s]'); if(!b) return; $('series').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    series=SERIES.find(x=>x.k===b.dataset.s); $('seriesNote').textContent=series.d; U.uTone.value.set(...series.tone); applyTint(); });
  $('tintPane').addEventListener('click',e=>{ const b=e.target.closest('button[data-i]'); if(!b) return; const row=b.closest('.tint-row'), z=row.dataset.z;
    row.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); const o=TINT[z].opts[+b.dataset.i]; tint[z]=o[1]==null?null:{v:o[1],kind:o[2]||''}; applyTint(); setCam(z==='rear'?'rear':'front'); });
  function applyTint(){ U.uRear.value=tint.rear?tint.rear.v:1; U.uFrontT.value=tint.front?tint.front.v:1; U.uFrontK.value=tint.front?({ath:1,cham:2}[tint.front.kind]||0):0;
    U.uWs.value=tint.ws?tint.ws.v:1; U.uWsK.value=tint.ws?({ath:1,cham:2}[tint.ws.kind]||0):0;
    const bad=['front','ws'].filter(z=>tint[z]&&tint[z].v<.7).map(z=>TINT[z].label.toLowerCase()), t=bad.join(' и ');
    $('tintWarn').hidden=!bad.length; $('tintWarn').textContent=bad.length?`${t[0].toUpperCase()+t.slice(1)}: темнее нормы ГОСТ по закону нельзя — возможен штраф. Показать можем, но клеим только по ГОСТ.`:''; estimate(); }
  $('toBook').onclick=()=>{ $('fCar').value=st.other?'':st.brand+' '+st.model;
    const svc=st.mode==='wrap'?'Оклейка цветной плёнкой':{full:'Защитная плёнка PPF — весь кузов',front:'PPF — «Стандарт»',impact:'PPF — «Максимальный»',anti:'PPF — зона риска «Городской»'}[st.pack]; BOOK_API?.(svc);
    const tt=Object.entries(tint).filter(([,v])=>v).map(([z,v])=>TINT[z].label+' '+(v.kind==='ath'?'LLumar AIR 80':v.kind==='cham'?'хамелеон':series.name+' '+Math.round(v.v*100)+'%'));
    $('fNote').value=(st.mode==='wrap'?(st.az?`Цветной полиуретан Азбука: ${st.az.n}, арт. ${st.az.a}`:`Винил: ${st.name}, ${FIN_LABEL[st.fin]}`):`PPF ${st.ppf.n}: ${PACKS.find(p=>p[0]===st.pack)[1]}${st.ws?'; лобовое '+st.ws.n:''}`)+(tt.length?`. Тонировка: ${tt.join(', ')}`:'');
    $('book').scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  pickListed();
}

/* ============ услуги: карточки и окно с описанием ============ */
const I=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const SVC=[
 {id:'wrap',star:true,svc:'Оклейка цветной плёнкой',try:'wrap',ic:I('<path d="M3 7h13a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h15"/><circle cx="16" cy="10" r="1"/>'),t:'Оклейка плёнками',tag:'Наша визитная карточка',
  s:'Цветной винил — глянец, мат, сатин, хром — и прозрачная защитная плёнка PPF: отдельные элементы, зоны риска или весь кузов.',p:'PPF: элементы {ppf_el} · зона риска {ppf_city} · полная оклейка: легковые {wrap_car}',
  i:'Меняем цвет машины или защищаем заводскую краску от сколов, песка и реагентов. Плёнка снимается без следа — при продаже машина остаётся в родном цвете.',
  l:['Осмотр и замер толщины ЛКП','Мойка, очистка и обезжиривание','Снятие фонарей, эмблем и ручек там, где это нужно для чистых стыков','Оклейка с заворотом плёнки под кромки','Выдержка и контроль каждого края перед выдачей'],
  tm:'Сроки назовём после осмотра: отдельные элементы — обычно в день обращения, полная оклейка — несколько дней.'},
 {id:'polish',svc:'Полировка',ic:I('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3"/>'),t:'Полировка',
  s:'Убираем голограммы, мелкие царапины и мутность лака. Фары полируем отдельно.',p:'кузов {polish} · фары {polish_lights}',
  i:'Возвращаем лаку глубину и блеск. Сначала замеряем толщину ЛКП — чтобы снимать ровно столько, сколько можно.',
  l:['Мойка и очистка от битума и металлических вкраплений','Замер толщины лака по элементам','Абразивная и финишная полировка в 2–3 этапа','Проверка результата при разном свете'],tm:'Обычно 1–2 дня в зависимости от состояния лака.'},
 {id:'ceramic',svc:'Керамика',ic:I('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>'),t:'Керамика',
  s:'Защитное покрытие: глубокий блеск, вода и грязь скатываются.',p:'{ceramic}',
  i:'Твёрдый прозрачный слой поверх лака: машину легче мыть, а цвет выглядит глубже. Хорошо сочетается с полировкой перед нанесением.',
  l:['Мойка, очистка и обезжиривание кузова','Лёгкая полировка при необходимости','Нанесение состава по элементам','Выдержка для полимеризации'],tm:'Обычно 1–2 дня вместе с подготовкой.'},
 {id:'clean',svc:'Химчистка салона',ic:I('<path d="M7 20V9a3 3 0 0 1 3-3h1v6h6a2 2 0 0 1 2 2v6"/><path d="M5 20h16"/><path d="M11 6V3"/>'),t:'Химчистка салона',
  s:'Кожа, ткань, алькантара, потолок и ковры — каждому материалу свой состав.',p:'{clean}',
  i:'Глубокая чистка всего салона с сушкой. После — защищаем кожу и пластик, чтобы они дольше выглядели новыми.',
  l:['Сиденья, двери, торпедо и потолок','Ковры и багажник','Чистка и кондиционирование кожи','Удаление запахов'],tm:'Обычно один день.'},
 {id:'tint',svc:'Тонировка',try:'tint',ic:I('<path d="M4 18L7 6h10l3 12z"/><path d="M8.5 6L7 18"/><path d="M12 9l3 3M11 13l2 2"/>'),t:'Тонировка',
  s:'Плёнки LLumar: по ГОСТ, атермальная, «хамелеон», задняя полусфера. Фары и задние фонари тонируем отдельно.',p:'стёкла {tint_front} · фары и фонари {tint_lights}',
  i:'Работаем с плёнками LLumar: ATR, керамической CTX, нанокерамикой IRX и атермальной AIR 80 для передних стёкол. Передние стёкла клеим только по ГОСТ: лобовое и передние боковые — от 70% светопропускания.',
  l:['Подбор плёнки под задачу: жара, приватность, связь','Замер светопропускания стекла','Точная выкройка и бесщелевая оклейка','Снятие старой тонировки — при необходимости'],tm:'Обычно несколько часов.'},
 {id:'armor',svc:'Бронирование фар и стёкол',ic:I('<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),t:'Бронирование',
  s:'Фары, лобовое стекло, глянцевые детали салона — плёнка берёт удары на себя.',p:'{armor_interior} · лобовое {armor_glass}',
  i:'Прозрачная плёнка на фарах, стёклах и глянцевых деталях салона: меньше сколов, царапин и потёртостей.',
  l:['Фары и противотуманки','Лобовое и боковые стёкла','Экраны и глянцевый пластик салона'],tm:'От пары часов до дня.'},
 {id:'chrome',svc:'Антихром',ic:I('<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v8M11 8v8M15 8v8"/>'),t:'Антихром',
  s:'Молдинги, решётка, эмблемы — в чёрный глянец или мат.',p:'{antichrome}',
  i:'Закрываем хромированные детали плёнкой — машина выглядит строже и современнее. Хром под плёнкой сохраняется.',
  l:['Молдинги окон и кузова','Решётка радиатора и эмблемы','Выбор фактуры: глянец, мат, сатин'],tm:'Обычно один день.'},
 {id:'chips',svc:'Ремонт сколов',ic:I('<path d="M4 20l6-6"/><path d="M14 4l6 6-8 8-6-6z"/><circle cx="17" cy="7" r="1"/>'),t:'Ремонт сколов',
  s:'Локально закрываем сколы и царапины, чтобы не перекрашивать деталь.',p:'по запросу',
  i:'Точечно восстанавливаем покрытие там, где камень пробил краску, — чтобы не пошла коррозия и скол не бросался в глаза.',
  l:['Очистка скола','Подбор краски в цвет','Заполнение и выравнивание','Полировка участка'],tm:'От нескольких часов.'},
 {id:'presale',svc:'Предпродажная подготовка',ic:I('<path d="M3 12l9-9 9 9-9 9z"/><circle cx="12" cy="12" r="2"/>'),t:'Предпродажная подготовка',
  s:'Мойка, полировка, химчистка — машина продаётся быстрее и дороже.',p:'по запросу',
  i:'Готовим машину к продаже или к фото для объявления: чистый салон, блестящий кузов, свежий вид.',
  l:['Мойка кузова','Полировка кузова и фар','Химчистка салона','Чернение шин и пластика'],tm:'Обычно 1–2 дня.'},
 {id:'alarm',svc:'Сигнализация',ic:I('<path d="M6 16V11a6 6 0 0 1 12 0v5"/><path d="M4 16h16"/><path d="M10 19a2 2 0 0 0 4 0"/>'),t:'Сигнализации и доп. оборудование',
  s:'Охранные комплексы, <a href="uslugi/ustanovka-avtozapuska-kazan.html">автозапуск</a>, камеры, парктроники.',p:'{alarm_fob}',
  i:'Ставим охранные системы и автозапуск, устанавливаем камеры, парктроники и другое доп. оборудование.',
  l:['Охранные комплексы и автозапуск','Камеры, парктроники и другое доп. оборудование'],tm:'Сроки зависят от комплекта — уточним при записи.'},
 {id:'biled',svc:'Bi-LED-линзы',try:'biled',ic:I('<circle cx="9" cy="12" r="5"/><path d="M15 9h6M15 12h6M15 15h6"/>'),t:'Bi-LED-линзы MTF Light',
  s:'Яркий белый свет с чёткой границей — дорогу видно дальше, встречных не слепит.',p:'{biled_std}',
  i:'Ставим в фары светодиодные Bi-LED-модули MTF Light вместо штатной оптики. Две версии: обычные — от 22 000 ₽, и DIGITAL с регулировкой цвета света от тёплого 3000 K до холодного 7000 K со смартфона — от 45 000 ₽.',
  l:['Разбор фар и установка Bi-LED-модулей','Настройка светотеневой границы на стенде','Герметизация и проверка фар','DIGITAL: цвет и яркость со смартфона, автоматический режим'],tm:'Обычно один день.'},
 {id:'noise',svc:'Шумоизоляция',try:'noise',ic:I('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M17 9l4 6M21 9l-4 6"/>'),t:'Шумоизоляция',
  s:'Двери, пол, арки, багажник — тише в салоне и лучше звучит музыка. Бессрочная гарантия.',p:'двери {noise_door} · салон {noise_pack}',
  i:'Снижаем шум дороги и двигателя в салоне. Состав работ и материалы подберём под машину и бюджет.',
  l:['Двери','Пол и багажник','Колёсные арки','Крыша'],tm:'Обычно 1–3 дня в зависимости от объёма.'},
 {id:'moto',svc:'Мотоцикл',ic:I('<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5L10 9h4l4.5 7.5M14 9l-1-3h3"/>'),t:'Мотоциклы',
  s:'Плёнка на бак и пластик, полировка, керамика — для байков тоже.',p:'{moto}',
  i:'Защищаем бак и пластик мотоцикла плёнкой, полируем и наносим керамику.',
  l:['PPF на бак и пластик','Полировка','Керамика'],tm:'Сроки — по объёму работ.'}
];
let TRY_API=null, pendingTab=null, BOOK_API=null;
// со страниц услуг: ../?try=ppf#tryon — сразу открыть нужную вкладку примерки
{ const t=new URLSearchParams(location.search).get('try'); if(['wrap','ppf','tint'].includes(t)) pendingTab=t; }
// карточка услуги → её отдельная страница (ссылка «Подробнее и цены» в окне услуги)
// карточка услуги → её страницы: обычные <a href> прямо в карточке (видны поисковикам без JS — пререндер) и ссылка в окне услуги
const SVC_LINKS={wrap:[['okleyka-avto-plenkoy-kazan','Оклейка цветной плёнкой'],['bronirovanie-avto-ppf-kazan','Бронирование PPF']],
  polish:[['polirovka-keramika-kazan','Полировка и керамика'],['polirovka-far-kazan','Полировка фар']],ceramic:[['polirovka-keramika-kazan','Подробнее']],
  clean:[['himchistka-salona-kazan','Подробнее']],tint:[['tonirovka-avto-kazan','Тонировка стёкол'],['tonirovka-far-kazan','Тонировка фар']],
  armor:[['bronirovanie-lobovogo-stekla-kazan','Бронирование лобового']],chrome:[['antihrom-kazan','Подробнее']],alarm:[['ustanovka-signalizacii-kazan','Подробнее']],biled:[['bi-led-linzy-kazan','Подробнее']],
  noise:[['shumoizolyaciya-avto-kazan','Подробнее']]};
const SVC_PAGE=Object.fromEntries(Object.entries(SVC_LINKS).map(([k,v])=>[k,v[0][0]]));
function initServices(){
  const grid=$('svcGrid'), dlg=$('svcDlg'); if(!grid) return;
  // карточка — блок со ссылками на страницы услуг; окно услуги открывает кнопка «Подробнее» или клик по карточке мимо ссылок
  const links=v=>v.id==='moto'?'<a href="#moto">Подробнее ↓</a>':(SVC_LINKS[v.id]||[]).map(([u,n])=>`<a href="uslugi/${u}.html">${n} →</a>`).join('');
  grid.innerHTML=SVC.map(v=>`<div class="card-btn${v.star?' star':''}" data-id="${v.id}">
    <span class="ic">${v.ic}</span>${v.tag?`<span class="tag">${v.tag}</span>`:''}<h3>${v.t}</h3><p>${v.s}</p><span class="price">${fp(v.p)}</span>${links(v)?`<span class="card-links">${links(v)}</span>`:''}<button type="button" class="more" aria-haspopup="dialog">Что входит →</button></div>`).join('');
  let cur=null;
  grid.addEventListener('click',e=>{ if(e.target.closest('a')) return; const b=e.target.closest('.card-btn'); if(!b) return; cur=SVC.find(v=>v.id===b.dataset.id);
    $('dlgIc').innerHTML=cur.ic; $('dlgTitle').textContent=cur.t; $('dlgPrice').textContent=fp(cur.p); $('dlgIntro').textContent=cur.i;
    $('dlgList').innerHTML=cur.l.map(x=>`<li>${x}</li>`).join(''); { const u=SVC_PAGE[cur.id], a=$('dlgLink'); a.hidden=!u; if(u) a.href='uslugi/'+u+'.html'; } $('dlgTime').textContent=cur.tm; $('dlgTry').hidden=!cur.try; $('dlgTry').textContent=cur.try==='biled'?'Посмотреть свет':cur.try==='noise'?'Рассчитать и послушать':'Примерить в 3D';
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open',''); });
  dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); });  // клик по фону закрывает
  $('dlgBook').onclick=()=>{ dlg.close(); BOOK_API?.(cur.svc==='Защитная плёнка PPF'?'PPF — «Стандарт»':cur.svc); $('book').scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  $('dlgTry').onclick=()=>{ dlg.close(); if(cur.try==='biled'||cur.try==='noise') openFold(cur.try); if(cur.try==='biled'){ $('biled').scrollIntoView({behavior:reduce?'auto':'smooth'}); return; } if(cur.try==='noise'){ $('noise').scrollIntoView({behavior:reduce?'auto':'smooth'}); return; } pendingTab=cur.try; if(TRY_API) TRY_API.mode(cur.try); $('tryon').scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  document.querySelectorAll('[data-go]').forEach(a=>a.addEventListener('click',()=>{ pendingTab=a.dataset.go; if(TRY_API) TRY_API.mode(a.dataset.go); }));
}


/* ============ Bi-LED: демонстрация света без 3D-моделей — ночная дорога на canvas ============ */
// Цвет по цветовой температуре (приближение Таннера Хелланда)
function kelvinRGB(k){ const t=k/100; let r,g,b;
  if(t<=66){ r=255; g=99.47*Math.log(t)-161.12; b=t<=19?0:138.52*Math.log(t-10)-305.04; }
  else { r=329.7*Math.pow(t-60,-0.1332); g=288.12*Math.pow(t-60,-0.0755); b=255; }
  const c=v=>Math.max(0,Math.min(255,Math.round(v))); return [c(r),c(g),c(b)]; }
function initBiled(){
  const cv=$('blCanvas'); if(!cv) return; const x=cv.getContext('2d');
  const MODES={halo:{k:3200,lm:1000,low:38,high:90,soft:1,int:.55,name:'Галоген'},std:{k:5500,lm:5000,low:90,high:200,soft:0,int:1,name:'Bi-LED'},pro:{k:5500,lm:5000,low:90,high:200,soft:0,int:1,name:'DIGITAL'}};
  const st={m:'std',beam:'low',k:5500,shown:0};
  // декорации: деревья, столбы, знак — фиксированные случайные позиции
  let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const trees=Array.from({length:26},(_,i)=>({d:4+i*7+rnd()*5,side:i%2?1:-1,off:1.4+rnd()*1.6,h:5+rnd()*4}));
  const W=()=>cv.width, H=()=>cv.height;
  function resize(){ const r=cv.getBoundingClientRect(), pr=Math.min(devicePixelRatio,2); cv.width=Math.round(r.width*pr); cv.height=Math.round(r.height*pr); }
  // перспектива: d — метры вперёд, xm — метры вбок от центра дороги
  const hz=()=>H()*.42, cam=1.2;
  const P=(xm,d,ym=0)=>{ const f=H()*.9/(d+2.2); return [W()/2+xm*f, hz()+(cam-ym)*f]; };
  function frame(){
    const w=W(), h=H(), m=MODES[st.m], k=st.m==='pro'?st.k:m.k, [cr,cg,cb]=kelvinRGB(k);
    const range=st.beam==='high'?m.high:m.low, I=m.int;
    x.globalCompositeOperation='source-over';
    // небо и земля
    let g=x.createLinearGradient(0,0,0,hz()); g.addColorStop(0,'#04050a'); g.addColorStop(1,'#0d1020'); x.fillStyle=g; x.fillRect(0,0,w,hz()+1);
    x.fillStyle='#050607'; x.fillRect(0,hz(),w,h-hz());
    // свечение города у горизонта
    g=x.createRadialGradient(w*.62,hz(),0,w*.62,hz(),w*.5); g.addColorStop(0,'rgba(90,70,140,.18)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,hz()+2);
    // освещённость точки дороги: падает с расстоянием, у ближнего — асимметричная граница (правая обочина освещена дальше)
    const lit=(xm,d,ym=0)=>{ let lim=range*(st.beam==='low'&&xm>1?1.2:1);
      if(st.beam==='low'&&ym>1.1) lim=Math.min(lim,m.soft?14:(xm>1?24:9)); // выше светотеневой границы темно — встречных не слепит
      const near=Math.pow(Math.max(range,30)*.42/(d+4),1.25); // свет угасает с расстоянием
      const cut=d<lim?1:Math.exp(-(d-lim)/(m.soft?9:3)); // у Bi-LED граница резкая, у галогена размытая
      const wide=st.beam==='high'?8:6, spread=Math.exp(-Math.pow(Math.max(0,Math.abs(xm)-wide+d*.02),2)/(m.soft?9:4));
      return Math.max(0,Math.min(1,I*near*cut*spread)); };
    // асфальт полосами по глубине
    for(let d=0.6; d<140; d+=d<20?0.5:d<60?1.5:4){ const d2=d+(d<20?0.5:d<60?1.5:4);
      const [l1,y1]=P(-4.5,d), [r1]=P(4.5,d), [l2,y2]=P(-4.5,d2), [r2]=P(4.5,d2); const L=lit(0,d);
      x.fillStyle=`rgb(${Math.round(12+L*cr*.46)},${Math.round(13+L*cg*.46)},${Math.round(15+L*cb*.46)})`;
      x.beginPath(); x.moveTo(l1,y1); x.lineTo(r1,y1); x.lineTo(r2,y2); x.lineTo(l2,y2); x.closePath(); x.fill();
      // обочины
      for(const sgn of [-1,1]){ const [a1]=P(sgn*4.5,d), [a2]=P(sgn*14,d), [b1]=P(sgn*4.5,d2), [b2]=P(sgn*14,d2); const Ls=lit(sgn*6,d)*.7;
        x.fillStyle=`rgb(${Math.round(6+Ls*cr*.18)},${Math.round(9+Ls*cg*.26)},${Math.round(6+Ls*cb*.14)})`; x.beginPath(); x.moveTo(a1,y1); x.lineTo(a2,y1); x.lineTo(b2,y2); x.lineTo(b1,y2); x.closePath(); x.fill(); } }
    // разметка: прерывистая по центру и сплошные по краям
    for(let d=2; d<120; d+=6){ const L=lit(0,d)*1.4+.04, [a,y1]=P(-.07,d), [b]=P(.07,d), [c,y2]=P(-.07,d+3), [e]=P(.07,d+3);
      x.fillStyle=`rgba(${cr},${cg},${cb},${Math.min(.95,L)})`; x.beginPath(); x.moveTo(a,y1); x.lineTo(b,y1); x.lineTo(e,y2); x.lineTo(c,y2); x.fill(); }
    for(const sx of [-4.3,4.3]){ x.beginPath(); for(let d=1; d<130; d+=2){ const [px,py]=P(sx,d); d===1?x.moveTo(px,py):x.lineTo(px,py); }
      x.strokeStyle=`rgba(${cr},${cg},${cb},${Math.min(.8,lit(sx,12)+.05)})`; x.lineWidth=Math.max(1,w/700); x.stroke(); }
    // деревья и столбы (от дальних к ближним)
    for(const t of [...trees].sort((a,b)=>b.d-a.d)){ const xm=t.side*(4.5+t.off+3); const [bx,by]=P(xm,t.d), [,ty]=P(xm,t.d,t.h); const f=(by-ty)/t.h;
      const L=lit(xm,t.d,1.5)*.9; x.fillStyle=`rgb(${Math.round(5+L*cr*.12)},${Math.round(8+L*cg*.2)},${Math.round(6+L*cb*.1)})`;
      x.beginPath(); x.moveTo(bx,ty); x.lineTo(bx-f*1.3,by-f*.6); x.lineTo(bx+f*1.3,by-f*.6); x.fill(); x.fillRect(bx-f*.12,by-f*.6,f*.24,f*.6); }
    // дорожный знак справа на 55 м: светоотражающий, «загорается», когда до него достаёт свет
    { const d=55, xm=6.2, [sx,sy]=P(xm,d,0), [,sy2]=P(xm,d,2.6), f=(sy-sy2)/2.6, L=Math.min(1,lit(xm,d,1.9)*2.2);
      x.fillStyle='#222'; x.fillRect(sx-f*.04,sy2,f*.08,sy-sy2);
      x.fillStyle=`rgba(${Math.round(30+L*225)},${Math.round(60+L*170)},${Math.round(120+L*120)},1)`; x.fillRect(sx-f*.45,sy2-f*.5,f*.9,f*.6);
      x.fillStyle=`rgba(255,255,255,${.15+L*.85})`; x.font=`700 ${Math.max(8,f*.28)}px system-ui,sans-serif`; x.textAlign='center'; x.fillText('Казань 12',sx,sy2-f*.12); }
    // пешеход на обочине на 40 м
    { const d=40, xm=-5.6, [px,py]=P(xm,d,0), [,ph]=P(xm,d,1.75), f=(py-ph)/1.75, L=Math.min(1,lit(xm,d,1)*1.8);
      x.fillStyle=`rgb(${Math.round(10+L*cr*.5)},${Math.round(10+L*cg*.5)},${Math.round(12+L*cb*.5)})`;
      x.beginPath(); x.arc(px,ph+f*.12,f*.12,0,Math.PI*2); x.fill(); x.fillRect(px-f*.17,ph+f*.25,f*.34,f*.75); x.fillRect(px-f*.15,ph+f*1,f*.12,f*.75); x.fillRect(px+f*.03,ph+f*1,f*.12,f*.75);
      if(L>.35){ x.fillStyle=`rgba(255,255,255,${(L-.35)*.9})`; x.fillRect(px-f*.17,ph+f*.6,f*.34,f*.06); } }
    // засветка от фар у капота
    x.globalCompositeOperation='lighter';
    for(const sx of [-.75,.75]){ const [fx,fy]=P(sx,0.6); g=x.createRadialGradient(fx,fy,0,fx,fy,w*(m.soft?.28:.22)); g.addColorStop(0,`rgba(${cr},${cg},${cb},${.22*I})`); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,w,h); }
    x.globalCompositeOperation='source-over';
    // капот снизу
    g=x.createLinearGradient(0,h*.86,0,h); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.4,'#030304'); x.fillStyle=g; x.beginPath(); x.moveTo(0,h); x.quadraticCurveTo(w/2,h*.84,w,h); x.fill();
  }
  function ui(){ const m=MODES[st.m], k=st.m==='pro'?st.k:m.k, [r,g,b]=kelvinRGB(k);
    $('blRange').textContent='~'+(st.beam==='high'?m.high:m.low)+' м'; $('blK').textContent=k+' K'; $('blLm').textContent=m.lm.toLocaleString('ru-RU')+' лм';
    $('blLens').style.setProperty('--lc',`rgb(${r},${g},${b})`); $('blLens').style.setProperty('--lg',`rgba(${r},${g},${b},${MODES[st.m].int*.6})`); $('blLensT').textContent=m.name;
    $('blTempWrap').hidden=st.m!=='pro'; $('blTempV').textContent=st.k+' K';
    document.querySelectorAll('#blMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===st.m));
    document.querySelectorAll('#blBeam button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b===st.beam));
    const sum=+String(PR[st.m==='pro'?'biled_pro':'biled_std']).replace(/\D/g,'')||(st.m==='pro'?45000:22000);
    frame(); }
  $('blMode').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; st.m=b.dataset.m; ui(); });
  $('blBeam').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; st.beam=b.dataset.b; ui(); });
  $('blTemp').addEventListener('input',e=>{ st.k=+e.target.value; ui(); });
  $('blBook').addEventListener('click',()=>{ BOOK_API?.('Bi-LED-линзы'); const n=$('fNote'); if(n) n.value=st.m==='pro'?'Bi-LED MTF DIGITAL (регулировка цвета 3000–7000 K)':'Bi-LED-линзы MTF Light, обычные'; $('book').scrollIntoView({behavior:reduce?'auto':'smooth'}); });
  new ResizeObserver(()=>{ resize(); frame(); }).observe(cv);
  resize(); ui();
}

/* ============ запись на время ============ */
// Два вида записи (договорились со специалистом по CRM):
//  • осмотр и консультация — слоты по 20 минут в календаре менеджера;
//  • запись на услугу — клиент видит, сколько дней машина пробудет у нас, и ближайшую дату, когда в цехе свободен бокс.
// Сейчас загрузка — демо. Когда WrapEng выдаст API, подставим SCHEDULE_URL: ответ в том же виде, что у demoSchedule().
const SCHEDULE_URL=null;   // например 'api/schedule.php'
// услуга → сколько длится (d — дней, h — часов)
const BOOK_SVC=[['Нужна консультация',0],['Оклейка цветной плёнкой',{d:6}],['Защитная плёнка PPF — весь кузов',{d:5}],['PPF — «Максимальный»',{d:3}],['PPF — «Стандарт»',{d:2}],['PPF — зона риска «Городской»',{d:2}],
  ['Полировка',{d:2}],['Керамика',{d:2}],['Полировка + керамика',{d:3}],['Химчистка салона',{d:1}],['Полировка фар',{h:1}],['Тонировка',{h:4}],['Бронирование фар и стёкол',{d:1}],['Антихром',{d:1}],
  ['Ремонт сколов',{d:1}],['Предпродажная подготовка',{d:2}],['Сигнализация',{d:1}],['Bi-LED-линзы',{d:1}],['Доп. оборудование',{d:1}],['Шумоизоляция',{h:8}],['Мотоцикл',{d:2}]];
const DAYS=21, OPEN=8.5, CLOSE=20.5;
const dayKey=d=>d.toISOString().slice(0,10);
// Загрузка цеха до подключения расписания WrapEng: боксы 1 и 2 всегда в работе (машины идут одна за другой),
// боксы 3–6 свободны, все окна консультаций открыты. Детерминированно — одинаково при каждом заходе в этот день.
function demoSchedule(start){
  let seed=+dayKey(start).replace(/-/g,''); const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const jobs=[['Полная оклейка PPF',5],['Оклейка цветной плёнкой',6],['Полировка + керамика',3],['PPF — полный перед',2],['Шумоизоляция',3],['Керамика',2],['Предпродажная подготовка',2]];
  const busy=name=>{ const list=[]; let day=-Math.floor(rnd()*3);
    while(day<DAYS+7){ const j=jobs[Math.floor(rnd()*jobs.length)]; list.push({from:day,to:day+j[1],label:j[0]}); day+=j[1]; }
    return {name,jobs:list}; };
  const posts=[busy('Бокс 1'),busy('Бокс 2'),...['Бокс 3','Бокс 4','Бокс 5','Бокс 6'].map(name=>({name,jobs:[]}))];
  return {posts,visits:new Set()};
}
function initBooking(){
  const days=$('days'), slots=$('slots'); if(!days) return;
  const wd=['вс','пн','вт','ср','чт','пт','сб'], mo=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
  const now=new Date(); now.setSeconds(0,0); const today=new Date(now); today.setHours(0,0,0,0);
  const list=[...Array(DAYS)].map((_,i)=>{ const d=new Date(today); d.setDate(today.getDate()+i); return d; });
  const fmt=d=>`${d.getDate()} ${mo[d.getMonth()]}`, hm=x=>`${String(Math.floor(x)).padStart(2,'0')}:${String(Math.round(x%1*60)).padStart(2,'0')}`;
  const plus=(i,n)=>{ const d=new Date(list[0]); d.setDate(d.getDate()+i+n); return d; };
  let S=demoSchedule(today);
  if(SCHEDULE_URL) fetch(SCHEDULE_URL).then(r=>r.json()).then(j=>{ S=j; draw(); }).catch(()=>{});
  const st={mode:'visit',svc:BOOK_SVC[0],day:null,t:null};
  // бокс свободен с дня i на n дней подряд?
  const postFree=(p,i,n)=>!p.jobs.some(j=>j.from<i+n&&j.to>i);
  const freePosts=i=>S.posts.filter(p=>postFree(p,i,1)).length;
  const canStart=(i,n)=>S.posts.some(p=>postFree(p,i,n));
  const len=()=>st.svc[1]||{};
  $('fService').innerHTML=BOOK_SVC.map(([n])=>`<option>${n}</option>`).join('');
  function draw(){
    const svcMode=st.mode==='service', L=len(), n=L.d||1;
    $('svcLabel').textContent=svcMode?'Услуга':'Что вас интересует';
    $('bDur').hidden=!svcMode;
    if(svcMode){ const first=list.findIndex((_,i)=>canStart(i,n)&&!(i===0&&now.getHours()>=11));
      $('bDur').innerHTML=L.h?`<b>≈ ${L.h} ч</b> — приезжаете к выбранному времени и ждёте в зоне отдыха или забираете вечером.`
        :L.d?`Машина пробудет у нас <b>≈ ${L.d} ${L.d===1?'день':L.d<5?'дня':'дней'}</b>.${first>=0?` Ближайшая дата, когда свободен бокс: <b>${fmt(list[first])}</b>, готово ≈ ${fmt(plus(first,L.d))}.`:' В ближайшие три недели цех загружен — оставьте заявку, подберём дату.'}`
        :'Выберите услугу — покажем, сколько дней займёт работа и когда есть место в цехе.';
      if(st.day==null||(L.d&&!canStart(st.day,n))) st.day=Math.max(0,first); }
    else if(st.day==null) st.day=0;
    days.innerHTML=list.map((d,i)=>{ let cls='', dot='';
      if(svcMode){ const f=freePosts(i), ok=L.d?canStart(i,n):f>0; cls=ok?'':'off'; dot=`<i class="${f===0?'full':f<=2?'mid':''}"></i>`; }
      return `<button type="button" data-i="${i}" class="${cls}" aria-pressed="${i===st.day}" ${cls?'aria-disabled="true"':''}><small>${i===0?'сегодня':i===1?'завтра':wd[d.getDay()]}</small><b>${d.getDate()}</b><small>${mo[d.getMonth()]}</small>${dot}</button>`; }).join('');
    { const sb=days.querySelector('[aria-pressed="true"]'); if(sb) days.scrollLeft=Math.max(0,sb.offsetLeft-days.offsetLeft-days.clientWidth/2+sb.offsetWidth/2); }
    // загрузка постов в выбранный день — чем занят пост и когда освободится
    $('posts').hidden=!svcMode;
    if(svcMode) $('posts').innerHTML=S.posts.map(p=>{ const j=p.jobs.find(j=>j.from<=st.day&&j.to>st.day);
      return j?`<div><s></s><span><b>${p.name}</b> · ${j.label}</span><em>освободится ${fmt(plus(0,j.to))}</em></div>`:`<div class="free"><s></s><span><b>${p.name}</b></span><em>свободен</em></div>`; }).join('')
      +'<p class="legend"><span><i></i>есть места</span><span><i class="mid"></i>1–2 бокса</span><span><i class="full"></i>цех занят</span></p>';
    // время: осмотр — сетка по 20 минут; услуга на несколько дней — время, к которому привезти машину
    const di=st.day, isToday=di===0, nowH=now.getHours()+now.getMinutes()/60;
    let times=[];
    if(!svcMode){ for(let m=0,x=OPEN;x<=CLOSE-1/3+1e-6;m++,x+=1/3) times.push({x,busy:S.visits.has(di+':'+m)}); }
    else if(L.h){ for(let x=OPEN;x<=CLOSE-L.h+1e-6;x+=1) times.push({x,busy:freePosts(di)===0}); }
    else { for(let x=OPEN;x<=11;x+=.5) times.push({x,busy:false}); }
    slots.innerHTML=times.map(({x,busy})=>{ const past=isToday&&x<=nowH+.5, dis=busy||past;
      return `<button type="button" data-t="${hm(x)}" ${dis?'disabled':''} aria-pressed="${st.t===hm(x)}">${hm(x)}${!svcMode&&busy&&!past?'<small>занято</small>':''}</button>`; }).join('')||'<p class="law">На сегодня время вышло — выберите другой день.</p>';
    if(st.t&&!times.some(({x})=>hm(x)===st.t)) st.t=null;
    $('dayHint').textContent=svcMode?(L.d?'День, когда привезёте машину':'День'):'День осмотра';
    $('slotHint').textContent=`${fmt(list[di])}: `+(!svcMode?'время осмотра':L.d?'во сколько привезёте машину':'время начала');
    $('bNote').textContent=!svcMode?'Осмотр занимает около 20 минут. Если перед вами задержится другой клиент или вы приедете не к своему времени, возможно, придётся немного подождать.'
      :'Это предварительная запись: администратор перезвонит, уточнит объём работ и подтвердит дату. Пока идут работы, машина стоит на нашей подземной парковке.';
    upd(); }
  const upd=()=>{ const L=len();
    $('whenLabel').textContent=st.t==null?'дата и время не выбраны'
      :st.mode==='visit'?`на осмотр ${fmt(list[st.day])}, ${st.t}`
      :L.d?`${st.svc[0]} — привезти ${fmt(list[st.day])} к ${st.t}, готово ≈ ${fmt(plus(st.day,L.d))}`
      :`${st.svc[0]} — ${fmt(list[st.day])}, ${st.t}`; };
  $('bMode').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; setMode(b.dataset.m); });
  function setMode(m){ st.mode=m; $('bMode').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));
    if(m==='service'&&!st.svc[1]){ st.svc=BOOK_SVC[1]; $('fService').value=st.svc[0]; } st.t=null; st.day=null; draw(); }
  $('fService').onchange=()=>{ st.svc=BOOK_SVC.find(x=>x[0]===$('fService').value); if(st.mode==='visit'&&st.svc[1]) {} st.t=null; if(st.mode==='service'){ if(!st.svc[1]) return setMode('visit'); st.day=null; } draw(); };
  days.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.classList.contains('off')) return; st.day=+b.dataset.i; st.t=null; draw(); });
  slots.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; slots.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); st.t=b.dataset.t; upd(); });
  // из примерки и карточек услуг: сразу запись на услугу
  BOOK_API=(name)=>{ const hit=BOOK_SVC.find(x=>x[0]===name)||BOOK_SVC.find(x=>x[0].startsWith(name)); if(!hit) return;
    st.svc=hit; $('fService').value=hit[0]; setMode(hit[1]?'service':'visit'); };
  draw();
  $('bookForm').addEventListener('submit',async e=>{ e.preventDefault(); const msg=$('formMsg'); msg.hidden=false; msg.classList.remove('err');
    const name=$('fName').value.trim(), phone=$('fPhone').value.replace(/\D/g,'');
    const bad=t=>{ msg.classList.add('err'); msg.innerHTML=`<span>${t}</span>`; };
    if(!name||phone.length<10) return bad('Укажите имя и телефон — минимум 10 цифр, чтобы мы могли подтвердить запись.');
    if(!st.t) return bad('Выберите день и время — или напишите в комментарии, когда удобно.');
    if(!$('fOk').checked) return bad('Отметьте согласие на обработку персональных данных — без него не можем принять заявку.');
    const when=$('whenLabel').textContent;
    const res=await sendLead({type:'booking',name,phone:$('fPhone').value,car:$('fCar').value,service:(st.mode==='visit'?'Осмотр: ':'')+st.svc[0],when,note:$('fNote').value,consent:true,website:e.target.website.value},true);
    const r=res.ok?'ok':res.demo?'demo':'fail';
    const ok=`<b>Заявка принята: ${when}.</b> Администратор перезвонит в течение 15 минут в рабочее время и подтвердит запись.`;
    // бесплатное подтверждение в Telegram: бот пришлёт услугу и время (SMS доходят не у всех операторов)
    // клиент уже нажимал «Старт» — бот сам прислал подтверждение (res.tg_sent)
    const tg=res.tg_confirm&&/^https:\/\/t\.me\//.test(res.tg_confirm)?`<div class="acts"><a class="btn btn-y btn-tg" href="${res.tg_confirm}" target="_blank" rel="noopener">Получить подтверждение в Telegram</a><small>Нажмите кнопку и «Старт» в чате с ботом — придут услуга, время и адрес. Следующие записи бот подтвердит сам.</small></div>`:'';
    if(r==='ok'){ msg.innerHTML=`<span>${ok}${res.tg_sent?' Подтверждение отправили вам в Telegram.':''}</span>${tg}`; window.mgGoal?.('form_book');
      msg.querySelector('.btn-tg')?.addEventListener('click',()=>window.mgGoal?.('tg_confirm_click'),{once:true}); }
    else if(r==='demo') msg.innerHTML=`<span><b>Запись собрана: ${when}.</b> Это демо-версия: на рабочем сайте заявка сразу придёт администратору.</span>`;
    else bad(res.rate?'Заявка только что отправлялась с этого устройства — подождите 20 секунд и нажмите ещё раз.':'Не получилось отправить — позвоните нам: <a href="tel:+79668020010">+7 (966) 802-00-10</a>.'); });
}

/* ============ отправка заявок: api/lead.php → Telegram и CRM WrapEng ============ */
// На демо-площадке PHP нет — тогда показываем, что заявка собрана, но никуда не отправляем.
async function sendLead(data,full){
  const R=v=>full?v:(v.ok?'ok':v.demo?'demo':'fail');
  try{ const r=await fetch('api/lead.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,page:location.href}),signal:AbortSignal.timeout?.(30000)});
    const ct=r.headers.get('content-type')||''; if(r.status>=500) return R({fail:true}); if(r.status===429) return R({fail:true,rate:true}); if(!/json/.test(ct)) return R({demo:true});
    const j=await r.json(); return R(j.ok?j:{fail:true}); }catch(e){ return R({demo:true}); }
}

// POST на наш сервер; на демо-площадке (без PHP) возвращает {demo:true}
async function api(url,data){ try{ const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout?.(30000)});
  if(r.status>=500) return {fail:true}; if(!/json/.test(r.headers.get('content-type')||'')) return {demo:true}; return await r.json(); }catch(e){ return {demo:true}; } }

/* ============ подарочные сертификаты ============ */
// Сертификат рисуем прямо в браузере (PNG 1600×1000) — его же отправляем на почту, в Telegram и даём скачать.
let LOGO_IMG=null, CAR_IMG=null;
function giftNumber(){ const d=new Date(), p=n=>String(n).padStart(2,'0'), a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r=crypto.getRandomValues(new Uint8Array(4));
  return `MG-${String(d.getFullYear()).slice(2)}${p(d.getMonth()+1)}${p(d.getDate())}-${[...r].map(x=>a[x%a.length]).join('')}`; }
async function giftPNG({amount,to,from,num}){
  if(!LOGO_IMG){ LOGO_IMG=new Image(); LOGO_IMG.src='logo.webp'; await LOGO_IMG.decode().catch(()=>{}); }
  if(!CAR_IMG){ CAR_IMG=new Image(); CAR_IMG.src='gift-car.webp'; await CAR_IMG.decode().catch(()=>{}); }
  const W=1600,H=1000,c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  const F='-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter","Segoe UI",Arial,sans-serif';
  const bg=x.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#1c1c1f'); bg.addColorStop(1,'#0a0a0b'); x.fillStyle=bg; x.fillRect(0,0,W,H);
  const gl=x.createRadialGradient(W,0,0,W,0,W*.75); gl.addColorStop(0,'rgba(245,194,27,.38)'); gl.addColorStop(1,'rgba(245,194,27,0)'); x.fillStyle=gl; x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(255,255,255,.03)'; x.lineWidth=3; for(let i=-H;i<W;i+=38){ x.beginPath(); x.moveTo(i,H); x.lineTo(i+H*.58,0); x.stroke(); }
  if(CAR_IMG.naturalWidth){ const cw=800, ch=cw*CAR_IMG.naturalHeight/CAR_IMG.naturalWidth; x.drawImage(CAR_IMG,W-cw-70,H-ch-175,cw,ch); }
  x.strokeStyle='#F5C21B'; x.lineWidth=4; x.beginPath(); x.roundRect(28,28,W-56,H-56,40); x.stroke();
  if(LOGO_IMG.naturalWidth) x.drawImage(LOGO_IMG,96,86,300,300*LOGO_IMG.naturalHeight/LOGO_IMG.naturalWidth);
  x.textAlign='right'; x.fillStyle='rgba(245,245,247,.72)'; x.font=`600 30px ${F}`; x.fillText('ПОДАРОЧНЫЙ СЕРТИФИКАТ',W-96,140);
  x.fillStyle='rgba(245,245,247,.5)'; x.font=`500 26px ${F}`; x.fillText('№ '+num,W-96,184);
  x.textAlign='left'; x.fillStyle='#F5C21B'; x.font=`800 ${amount>=100000?150:170}px ${F}`; x.shadowColor='rgba(0,0,0,.6)'; x.shadowBlur=30; x.fillText(amount.toLocaleString('ru-RU')+' ₽',92,560); x.shadowBlur=0;
  x.fillStyle='#f5f5f7'; x.font=`600 50px ${F}`; x.fillText(to?`Кому: ${to}`:'Для вас',96,660);
  if(from){ x.fillStyle='rgba(245,245,247,.7)'; x.font=`500 36px ${F}`; x.fillText(`От: ${from}`,96,716); }
  const till=new Date(); till.setFullYear(till.getFullYear()+1);
  x.fillStyle='rgba(245,245,247,.62)'; x.font=`500 28px ${F}`;
  x.fillText(`На любые услуги студии · действует до ${till.toLocaleDateString('ru-RU')} · активируется после оплаты`,96,852);
  x.fillText('Автостудия «Мустанг» · Казань, ул. Аделя Кутуя, 110Д, корп. 4 · +7 (966) 802-00-10',96,900);
  return c.toDataURL('image/jpeg',.9);   // JPEG в 10+ раз легче PNG — оформление не ждёт загрузки картинки
}
function initGift(){
  const box=$('giftAmounts'); if(!box) return; let amount=10000;
  const draw=()=>{ $('gcSum').textContent=rub(amount); $('gcTo').textContent=$('gTo').value.trim()||'Для вас'; $('gcFrom').textContent=$('gFrom').value.trim()?'От: '+$('gFrom').value.trim():''; };
  box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    $('gCustomWrap').hidden=b.dataset.v!=='custom'; if(b.dataset.v!=='custom') amount=+b.dataset.v; else amount=+$('gCustom').value||amount; draw(); });
  $('gCustom').addEventListener('input',e=>{ amount=Math.max(1000,+e.target.value||0); draw(); });
  ['gTo','gFrom'].forEach(id=>$(id).addEventListener('input',draw));
  const send=()=>[...$('gSend').querySelectorAll('[aria-pressed="true"]')].map(b=>b.dataset.v);
  $('gSend').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'); $('gEmailWrap').hidden=!send().includes('email'); });
  $('giftForm').addEventListener('submit',async e=>{ e.preventDefault(); const act=e.submitter?.value||'order'; const m=$('giftMsg'); m.hidden=false; m.classList.remove('err');
    const bad=t=>{ m.classList.add('err'); m.innerHTML=`<span>${t}</span>`; };
    const name=$('gFrom').value.trim(), phone=$('gPhone').value, email=$('gEmail').value.trim(), via=send();
    if(!name||phone.replace(/\D/g,'').length<10) return bad('Укажите ваше имя и телефон — свяжемся, чтобы договориться об оплате.');
    if(via.includes('email')&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad('Укажите e-mail, на который прислать сертификат, или снимите галочку «На почту».');
    if(!$('gOk').checked) return bad('Отметьте согласие на обработку персональных данных.');
    // Telegram откроем сами: окно создаём сразу по нажатию (иначе браузер заблокирует), адрес бота подставим после ответа сервера
    const tgWin=via.includes('tg')&&act==='order'?window.open('','_blank'):null;
    // пока идёт оформление — кнопки заблокированы, в окне сообщения крутится индикатор с понятным текстом
    const btns=[...e.target.querySelectorAll('button[type=submit]')], done=()=>btns.forEach(x=>x.disabled=false);
    const busy=t=>{ m.classList.remove('err'); m.innerHTML=`<span class="busy"><i class="spin"></i>${t}</span>`; };
    btns.forEach(x=>x.disabled=true);
    busy(act==='pay'?'Оформляем сертификат и готовим оплату…':'Оформляем сертификат…');
    m.scrollIntoView({block:'nearest',behavior:'smooth'});
    const num=giftNumber(), png=await giftPNG({amount,to:$('gTo').value.trim(),from:name,num});
    const dl=`<a class="btn btn-ghost" href="${png}" download="certificate-${num}.jpg">Скачать сертификат</a>`;
    const res=await sendLead({type:'gift',name,phone,email,send:via,num,png,amount,gift_to:$('gTo').value,consent:true,website:e.target.website.value},true);
    if(res.ok) window.mgGoal?.('form_gift');
    const pay=`<button class="btn btn-y" type="button" data-pay="${num}">Оплатить онлайн</button>`;
    if(res.ok&&act!=='order'){ busy('Открываем защищённую страницу оплаты Т-Банка…'); const r=await api('api/pay.php',{num}); if(r.ok&&r.url){ location.href=r.url; return; } var payErr=r.demo?'':r.error||'нет ответа'; }
    done();
    if(tgWin){ if(res.ok&&res.tg_link){ try{ tgWin.location.href=res.tg_link; }catch(e){} } else tgWin.close(); }
    if(res.ok){ const tg=res.tg_link?`<a class="btn btn-y" href="${res.tg_link}" target="_blank" rel="noopener">Получить в Telegram</a>`:'';
      m.innerHTML=`<span><b>Сертификат № ${num} на ${rub(amount)} оформлен.</b> ${via.includes('email')?`Отправили на ${email}. `:''}${via.includes('sms')?`Ссылку на сертификат отправили по SMS на ${phone}. `:''}${res.tg_link?'В Telegram открылся чат с нашим ботом — нажмите «Старт», и он пришлёт сертификат (если Telegram не открылся — кнопка ниже). ':''}Оплатите онлайн — и он сразу активируется.</span><div class="acts">${pay}${tg}${dl}</div>${typeof payErr!=='undefined'&&payErr?`<span class="paynote" style="width:100%;font-size:13px;color:var(--muted)">${payErr==='not_configured'?'Онлайн-оплата скоро заработает — администратор перезвонит и пришлёт ссылку на оплату.':'Страница оплаты не открылась. Нажмите «Оплатить онлайн» ещё раз или позвоните: +7 (966) 802-00-10.'}</span>`:''}`; }
    else if(res.demo) m.innerHTML=`<span><b>Сертификат № ${num} на ${rub(amount)} собран.</b> Это демо-версия: на рабочем сайте ${act==='pay'?'сейчас открылась бы страница оплаты Т-Банка (карта или СБП), а сертификат пришёл ':'он придёт '}${via.map(v=>v==='email'?'на почту':v==='sms'?'по SMS':'в Telegram').join(' и ')||'администратору'}. Скачать можно уже сейчас:</span><div class="acts">${pay}${dl}</div>`;
    else bad(res.rate?'Сертификат только что оформлялся с этого устройства — подождите 20 секунд и нажмите ещё раз.':'Не получилось отправить — позвоните нам: <a href="tel:+79668020010">+7 (966) 802-00-10</a>.'); });
  $('giftMsg').addEventListener('click',async e=>{ const b=e.target.closest('[data-pay]'); if(!b) return; b.disabled=true; b.textContent='Переходим к оплате…';
    const r=await api('api/pay.php',{num:b.dataset.pay});
    if(r.ok&&r.url){ location.href=r.url; return; }
    b.disabled=false; b.textContent='Оплатить онлайн'; b.parentElement.querySelector('.paynote')?.remove();
    b.parentElement.insertAdjacentHTML('beforeend',`<span class="paynote" style="width:100%;font-size:13px;color:var(--muted)">${r.demo?'Это демо-версия: на рабочем сайте откроется защищённая страница оплаты Т-Банка (карта или СБП).':r.error==='paid'?'Этот сертификат уже оплачен.':r.error==='not_configured'?'Онлайн-оплата скоро заработает — администратор перезвонит и пришлёт ссылку на оплату.':`Страница оплаты не открылась (${String(r.error||'нет ответа').replace(/[<>&]/g,'')}). Попробуйте ещё раз или позвоните: +7 (966) 802-00-10.`}</span>`); });
  // возврат со страницы оплаты
  const q=new URLSearchParams(location.search);
  if(q.get('paid')||q.get('fail')){ const m=$('giftMsg'); m.hidden=false; if(q.get('fail')) m.classList.add('err');
    m.innerHTML=q.get('paid')?`<span><b>Оплата прошла — сертификат № ${q.get('paid').replace(/[^A-Z0-9-]/g,'')} активирован.</b> Подтверждение пришлём на почту и в Telegram.</span>`:`<span>Оплата не прошла. Попробуйте ещё раз или позвоните: <a href="tel:+79668020010">+7 (966) 802-00-10</a>.</span>`; }
  draw();
}

/* ============ ШУМОИЗОЛЯЦИЯ: калькулятор по зонам с 3D ============ */
// дБ — насколько тише в салоне на 100 км/ч (ориентировочно, суммируются с затуханием); цены — [легковой, кроссовер, джип/минивэн].
const NOISE_BASE=70;
const NZ=[
  {k:'doors',t:'Двери',c:'шум улицы, звук музыки',db:3,p:18000,unit:'за 4 двери',d:'Шум улицы и соседних машин в пробке. Двери — корпус для динамиков: музыка звучит плотнее, двери закрываются с глухим «дорогим» звуком.'},
  {k:'floor',t:'Пол и днище',c:'гул шин и дороги',db:4,p:35000,d:'Гул шин и дорожного покрытия — главный источник шума на трассе. Самая заметная разница на скорости.'},
  {k:'roof',t:'Крыша',c:'дождь, град, ветер',db:1.5,p:10000,d:'Барабанная дробь дождя и града, вибрация крыши, свист ветра на скорости. Летом салон меньше нагревается.'},
  {k:'arches',t:'Колёсные арки',c:'камни, песок, шипы',db:3,p:18000,d:'Удары камней и песка, шуршание шин, хруст шипов зимой. Обрабатываем арки снаружи и со стороны салона.'},
  {k:'trunk',t:'Багажник',c:'выхлоп, задняя подвеска',db:1.5,p:12000,d:'Гул выхлопа и задней подвески, резонанс пустого багажника — особенно у хэтчбеков, универсалов и кроссоверов.'},
  {k:'hood',t:'Капот',c:'звук двигателя',db:1.5,p:0,d:'Капот с шумоизоляцией меньше «звенит»: мотор слышно тише на прогреве, на холостом ходу и при разгоне.'},
  {k:'dash',t:'Торпедо',c:'скрипы панели, шум мотора',db:2,p:25000,d:'Снимаем панель: убираем скрипы и «сверчков», изолируем моторный щит со стороны салона — двигатель слышно заметно меньше.'}
];
// Комплекс «салон»: двери, пол, крыша, багажник — пакетная цена
const NZ_PACK={set:[0,1,2,4],price:75000};
// Материалы SGM Prime (Premium Series) — с доски в студии. v — вибропоглотители (КМП — коэффициент механических потерь, чем выше, тем лучше гасит вибрацию), b — шумоизоляторы.
const SGM=[
  {k:'air-ultima',n:'Air Ultima',g:'v',th:'2,1',w:'2,27',x:'КМП 0,36'},{k:'air-qorum',n:'Air Qorum',g:'v',th:'3,1',w:'3,28',x:'КМП 0,44'},
  {k:'onyx-atom',n:'Onyx Atom',g:'v',th:'2,1',w:'4,4',x:'КМП 0,41'},{k:'onyx-quantum',n:'Onyx Quantum',g:'v',th:'3,1',w:'6,1',x:'КМП 0,49'},
  {k:'dual',n:'Dual',g:'v',th:'4',w:'6,5',x:'КМП 0,68'},
  {k:'barrier-lazure',n:'Barrier Lazure',g:'b',th:'5',w:'3,5',x:'до 28 дБ'},{k:'barrier-ultra',n:'Barrier Ultra',g:'b',th:'6',w:'5,5',x:'до 33 дБ'},
  {k:'barrier-mix',n:'Barrier Mix',g:'b',th:'6',w:'6',x:'до 35 дБ'},{k:'barrier-mix-profi',n:'Barrier Mix Profi',g:'b',th:'9',w:'8',x:'до 38 дБ'},
  {k:'roof',n:'Roof',g:'b',th:'10',w:'0,95',x:'до 20 дБ'}];
// какими материалами делаем каждую зону (порядок как в NZ)
const NZ_MAT=[['Air','Barrier Lite',['air-qorum']],['Onyx','Barrier Ultra',['onyx-quantum','barrier-ultra']],['Onyx','Roof',['onyx-atom','roof']],
  ['Dual','Barrier Mix / Mix Profi',['dual','barrier-mix']],['Onyx','Barrier Ultra',['onyx-quantum','barrier-ultra']],['Dual','Barrier Mix / Mix Profi',['dual','barrier-mix-profi']],['','',[]]];
function renderSGM(){ const el=$('sgmGrid'); if(!el) return;
  const card=m=>`<figure class="sgm"><img src="sgm/${m.k}.webp" alt="Образец ${m.n}" loading="lazy" width="600" height="382"><figcaption><b>${m.n}</b><span>${m.th} мм · ${m.w} кг/м² · ${m.x}</span></figcaption></figure>`;
  el.innerHTML=`<p class="fin-name">Вибропоглотители — гасят вибрацию металла, первый слой</p><div class="sgm-row">${SGM.filter(m=>m.g==='v').map(card).join('')}</div>
    <p class="fin-name">Шумоизоляторы — отсекают звук, второй слой</p><div class="sgm-row">${SGM.filter(m=>m.g==='b').map(card).join('')}</div>`; }
async function initNoise(){
  const canvas=$('noiseCanvas'); if(!canvas) return;
  const renderer=makeRenderer(canvas); renderer.toneMappingExposure=1.05;
  const scene=new THREE.Scene(); const pmrem=new THREE.PMREMGenerator(renderer); scene.environment=studioEnv(pmrem);
  const camera=new THREE.PerspectiveCamera(small?40:30,1,.05,80);
  const cam=orbit(canvas,camera,{az:.9,pol:1.1,dist:small?9:8.3,target:new THREE.Vector3(0,.55,0),polMin:.4,polMax:1.5,auto:true,speed:.12});
  const resize=()=>{ const r=canvas.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize(); const tune=adaptive(renderer,resize);
  const U=makeUniforms(), paint=makePaint(U,'#2c3038'); Object.assign(paint,FIN.metal);
  const on=new Set(), st={cls:1,key:'vesta'}; let car=null, doors=[], size=null, seq=0;
  // подписи зон поверх 3D: точка на машине + название и от чего спасает
  const stage=canvas.parentElement, lay=document.createElement('div'); lay.className='nzlab'; stage.appendChild(lay);
  lay.innerHTML=NZ.map((z,i)=>`<button type="button" data-i="${i}"><i></i><b>${z.t}</b><span>${z.c}</span></button>`).join('');
  const labs=[...lay.children], v3=new THREE.Vector3();
  const anchor=i=>{ const h=size.y, w=size.x/2, L=LEN/2; return [[w,h*.45,-.05],[w,.08,-.35],[0,h*1.01,-.25],[w,.4,L*.64],[0,h*.72,-L*.93],[0,h*.64,L*.8],[0,h*.7,L*.3]][i]; };
  lay.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const i=+b.dataset.i, inp=$('nzList').querySelector(`.nz[data-i="${i}"] input`); inp.click(); });
  runWhenVisible(canvas,dt=>{ cam.update(dt);
    doors.forEach(d=>{ d.target=on.has(0)?1:0; d.open+=(d.target-d.open)*Math.min(1,dt*3); d.pivot.rotation.y=d.sign*d.open*1.05; });
    renderer.render(scene,camera); tune(dt);
    if(size){ const r=canvas.getBoundingClientRect(); labs.forEach((el,i)=>{ const a=anchor(i); v3.set(a[0],a[1],a[2]); const toCam=camera.position.clone().sub(v3).normalize();
      const nrm=new THREE.Vector3(Math.sign(a[0]),i===2||i===6?1:0,i===4?-1:i===5||i===6?1:0).normalize(); v3.project(camera);
      const vis=v3.z<1&&toCam.dot(nrm)>-.15; el.style.transform=`translate(${(v3.x*.5+.5)*r.width}px,${(-v3.y*.5+.5)*r.height}px)`;
      el.classList.toggle('on',on.has(i)); el.style.opacity=vis?1:0; el.style.pointerEvents=vis?'auto':'none'; }); } });
  const sel=$('nzCar'), brands=[...new Set(CARS3D.map(c=>c[0]))];
  sel.innerHTML=brands.map(b=>`<optgroup label="${b}">${CARS3D.filter(c=>c[0]===b).map(c=>`<option value="${c[3]}">${b} ${c[1]}</option>`).join('')}</optgroup>`).join('');
  sel.value='vesta';
  async function show(k){ const my=++seq; $('nzLoad').hidden=false; await registry();
    try{ const res=await buildCar(k,U,paint); if(my!==seq) return; if(car) scene.remove(car); car=res.car; doors=res.doors; size=res.size; scene.add(car); }catch(e){} $('nzLoad').hidden=true; }
  sel.onchange=()=>{ const c=CARS3D.find(c=>c[3]===sel.value); st.cls=c[2]; st.key=c[3]; $('nzModel').textContent=c[0]+' '+c[1]; show(c[3]); calc(); list(); };
  const list=()=>{ $('nzList').innerHTML=NZ.map((z,i)=>`<label class="nz" data-i="${i}"><input type="checkbox" ${on.has(i)?'checked':''}><b>${z.t}</b><em>−${String(z.db).replace('.',',')} дБ</em><p>${z.d}</p><span class="mat">${NZ_MAT[i][2].length?NZ_MAT[i][2].map(k=>`<img src="sgm/${k}.webp" alt="" width="36" height="21">`).join('')+`SGM Prime: ${NZ_MAT[i][0]} + ${NZ_MAT[i][1]}`:'Материалы подбираем под модель'}</span><small>${z.p?`от ${rub(z.p)}${z.unit?' '+z.unit:''}`:'в подарок'}</small></label>`).join(''); };
  // камера поворачивается к выбранной зоне
  const VIEW=[[Math.PI/2,1.25],[.9,1.48],[.6,.45],[1.1,1.3],[Math.PI+.7,1.05],[.5,1.0],[.25,.95]];
  function calc(){ const v=[0,0,0,0,0,0,0]; on.forEach(i=>v[i]=1); U.uNzA.value.set(v[0],v[1],v[2]); U.uNzB.value.set(v[3],v[4],v[5]);
    // децибелы складываются не линейно — каждая следующая зона даёт чуть меньше
    let red=0; [...on].map(i=>NZ[i].db).sort((a,b)=>b-a).forEach((d,j)=>red+=d*Math.pow(.85,j));
    const after=Math.round((NOISE_BASE-red)*10)/10, hasPack=NZ_PACK.set.every(i=>on.has(i)), pack=hasPack&&on.size===NZ_PACK.set.length, sum=(hasPack?NZ_PACK.price:0)+[...on].filter(i=>!(hasPack&&NZ_PACK.set.includes(i))).reduce((s,i)=>s+NZ[i].p*(NZ[i].per||1),0), all=on.size===NZ.length;
    $('nzBefore').textContent=NOISE_BASE; $('nzAfter').textContent=String(after).replace('.',',');
    $('nzBar').style.left=`calc(${Math.max(0,Math.min(100,(after-55)/(NOISE_BASE-55)*100))}% - 6px)`;
    $('nzFeel').textContent=!red?'без изменений':red>=10?'в 2 раза тише на слух':red>=6?'заметно тише — разговор без повышения голоса':'тише, особенно на трассе';
    $('nzSub').textContent=on.size?[...on].map(i=>NZ[i].t.toLowerCase()).join(', '):'выберите зоны справа';
    $('nzLabel').textContent=on.size?(pack?'комплекс «салон»: двери, пол, крыша, багажник':hasPack?`комплекс «салон» + ${[...on].filter(i=>!NZ_PACK.set.includes(i)).map(i=>NZ[i].t.toLowerCase()).join(', ')}`:all?'все зоны':`${on.size} ${on.size===1?'зона':on.size<5?'зоны':'зон'}`):'выберите зоны';
    $('nzSum').textContent=on.size?'от '+rub(sum):'—';
    }
  $('nzList').addEventListener('change',e=>{ const l=e.target.closest('.nz'); if(!l) return; const i=+l.dataset.i;
    e.target.checked?on.add(i):on.delete(i); if(e.target.checked) cam.set(VIEW[i][0],VIEW[i][1]); calc(); });
  $('nzList').addEventListener('mouseover',e=>{ const l=e.target.closest('.nz'); U.uNzH.value=l?+l.dataset.i:-1; });
  $('nzList').addEventListener('mouseleave',()=>{ U.uNzH.value=-1; });
  $('nzBook').onclick=()=>{ BOOK_API?.('Шумоизоляция'); $('fCar').value=sel.options[sel.selectedIndex].text;
    $('fNote').value=on.size?'Шумоизоляция: '+[...on].map(i=>NZ[i].t.toLowerCase()).join(', '):''; $('book').scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  $('nzPack').onclick=()=>{ on.clear(); NZ_PACK.set.forEach(i=>on.add(i)); list(); calc(); cam.set(VIEW[0][0],VIEW[0][1]); };
  list(); calc(); renderSGM(); show('vesta'); $('nzModel').textContent='Lada Vesta';
  initNoiseSound(()=>on);
}
// Звук «до / после»: синтезируем шум салона на 100 км/ч и приглушаем его по выбранным зонам. Это имитация — реальный замер делаем шумомером.
// Источники: гул дороги (низ), шорох шин (середина), ветер (верх), мотор, дождь по крыше. Каждая зона гасит «свои» частоты.
// Звуковая схема отдельно от интерфейса — так её можно проверить и без колонок (OfflineAudioContext).
function nzGraph(ctx){
  const noiseBuf=kind=>{ const n=ctx.sampleRate*4, b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let l=0,b0=0,b1=0,b2=0;
      for(let i=0;i<n;i++){ const w=Math.random()*2-1;
        if(kind==='brown'){ l=(l+.02*w)/1.02; d[i]=l*3.5; }
        else if(kind==='pink'){ b0=.997*b0+w*.029591; b1=.985*b1+w*.032534; b2=.95*b2+w*.048056; d[i]=(b0+b1+b2+w*.1848)*.5; }
        else if(kind==='rain'){ d[i]=Math.random()<.0009?w*(0.4+Math.random()*.6):0; }
        else d[i]=w; } }
    const s=ctx.createBufferSource(); s.buffer=b; s.loop=true; s.start(); return s; };
  const master=ctx.createGain(); master.gain.value=0;
  const tone=ctx.createBiquadFilter(); tone.type='lowpass'; tone.frequency.value=16000; tone.Q.value=.5;   // «глухость» салона после изоляции
  master.connect(tone).connect(ctx.destination);
  const band=(src,type,f,q,g)=>{ const fl=ctx.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const gn=ctx.createGain(); gn.gain.value=g; src.connect(fl).connect(gn).connect(master); return gn; };
  const brown=noiseBuf('brown'), pink=noiseBuf('pink'), white=noiseBuf('white'), rain=noiseBuf('rain');
  // «дорога»: медленная модуляция громкости, как неровности асфальта
  const lfo=ctx.createOscillator(), lfoG=ctx.createGain(); lfo.frequency.value=.35; lfoG.gain.value=.25; lfo.connect(lfoG); lfo.start();
  const mod=ctx.createGain(); mod.gain.value=1; lfoG.connect(mod.gain); brown.connect(mod);
  const eng=(()=>{ const o=ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=52; const o2=ctx.createOscillator(); o2.type='square'; o2.frequency.value=104;
    const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=260; const g=ctx.createGain(); g.gain.value=.07; o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start(); return g; })();
  return {master,tone,road:band(mod,'lowpass',180,.7,1),tyre:band(pink,'bandpass',700,.6,.5),hiss:band(white,'bandpass',2500,.8,.18),
    wind:band(white,'highpass',4500,.4,.09),rain:band(rain,'bandpass',3000,.7,.35),eng};
}
// Уровни источников для режима: 0 двери, 1 пол, 2 потолок, 3 арки, 4 багажник, 5 капот. Каждая зона гасит «свои» частоты.
function nzLevels(after,z){ const has=i=>after&&z.has(i), k=after?Math.min(1,z.size/6):0;
  return {road:(has(1)?.25:1)*(has(4)?.7:1)*(has(3)?.75:1), tyre:.5*(has(3)?.2:1)*(has(1)?.55:1)*(has(0)?.75:1), hiss:.18*(has(0)?.25:1)*(has(3)?.6:1),
    wind:.09*(has(0)?.3:1)*(has(2)?.35:1), rain:.35*(has(2)?.12:1), eng:.07*(has(5)?.35:1)*(has(6)?.4:1)*(has(1)?.8:1), tone:16000-k*13500, master:after?.9-k*.2:.9}; }
function initNoiseSound(getOn){
  const box=$('nzSound'); if(!box) return; let ctx=null, N=null, mode=null, auto=null, unlock=null;
  const hint=$('nzSoundHint');
  const zones=()=>{ const on=getOn(); return on.size?on:new Set([0,1,2,3,4,5,6]); };
  function apply(){
    if(N){ const t=ctx.currentTime, L=nzLevels(mode==='after',zones());
      ['road','tyre','hiss','wind','rain','eng'].forEach(k=>N[k].gain.setTargetAtTime(L[k],t,.12));
      N.tone.frequency.setTargetAtTime(L.tone,t,.15); N.master.gain.setTargetAtTime(mode?L.master:0,t,.1); }
    box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m==='ab'?!!auto:x.dataset.m===mode&&!auto));
    if(hint) hint.textContent=!mode?'Имитация шума в салоне на 100 км/ч — лучше в наушниках'
      :mode==='after'?`Сейчас: ПОСЛЕ — ${getOn().size?[...getOn()].map(i=>NZ[i].t.toLowerCase()).join(', '):'весь салон (зоны не выбраны)'}`:'Сейчас: ДО — машина без шумоизоляции';
  }
  const stop=()=>{ clearInterval(auto); auto=null; mode=null; apply(); unlock?.pause(); };
  box.addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b) return;
    if(!ctx){ ctx=new (window.AudioContext||window.webkitAudioContext)(); N=nzGraph(ctx);
      // iPhone: без обычного <audio> Web Audio молчит в беззвучном режиме — запускаем тихую дорожку
      unlock=new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='); unlock.loop=true; }
    ctx.resume(); unlock.play().catch(()=>{});
    if(b.dataset.m==='ab'){ if(auto){ stop(); return; } mode='before'; auto=setInterval(()=>{ mode=mode==='before'?'after':'before'; apply(); },3000); apply(); return; }
    clearInterval(auto); auto=null; mode=mode===b.dataset.m?null:b.dataset.m; apply(); if(!mode) unlock.pause(); });
  $('nzList').addEventListener('change',()=>apply());
  setInterval(()=>{ if(!mode) return; const r=$('noise').getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) stop(); },800);
}
window.__nz={nzGraph,nzLevels};

/* ============ акции и обучение ============ */
// Акции и курсы владелец ведёт в админке (/admin/) → data/content.json; ниже — запасной вариант. Акция с датой until после этой даты скрывается сама.
const PROMOS=[
  {tag:'Подарок',t:'Оклейка фар в подарок',d:'Оклеиваем капот плёнкой целиком — фары защитим плёнкой бесплатно.',svc:'PPF — «Стандарт»',note:'Акция: капот целиком + оклейка фар в подарок',btn:'Записаться'},
  {tag:'Подарок',t:'Антидождь на все стёкла',d:'Бронируем кузов плёнкой по зонам риска — наносим антидождь на все стёкла в подарок.',svc:'PPF — зона риска «Городской»',note:'Акция: зоны риска + антидождь на все стёкла в подарок',btn:'Записаться'},
];
const COURSES=[
  {t:'Оклейка защитной плёнкой PPF',d:'Подготовка кузова, раскрой, оклейка с заворотом кромок, сложные элементы — бампер и зеркала.',l:['практика на реальных машинах','работа с плёнками «Азбуки Плёнок»','сертификат студии'],time:'5 дней'},
  {t:'Тонировка',d:'Выкройка, формовка по стеклу, оклейка задней полусферы и передних стёкол по ГОСТ, снятие старой плёнки.',l:['плёнки LLumar','замер светопропускания','сертификат студии'],time:'3 дня'},
  {t:'Полировка и керамика',d:'Замер ЛКП, абразивная и финишная полировка, подготовка и нанесение керамики, контроль при разном свете.',l:['круги и пасты — наши','практика на машинах клиентов','сертификат студии'],time:'4 дня'}
];
function initPromoEdu(){
  const today=new Date().toISOString().slice(0,10), fmt=d=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
  const list=PROMOS.filter(p=>(!p.until||p.until>=today)&&(!p.from||p.from<=today||p.from.slice(0,7)<=new Date(Date.now()+86400e3*7).toISOString().slice(0,7)));
  $('promo').hidden=!list.length;
  const daysLeft=d=>Math.ceil((new Date(d+'T23:59:59')-new Date())/864e5), started=p=>!p.from||p.from<=today;
  // главная акция — с ограниченным сроком (крупная карточка на всю ширину), остальные ниже
  const ord=[...list].sort((a,b)=>(b.until?1:0)-(a.until?1:0));
  const left=p=>!p.until?'':!started(p)?`стартует ${fmt(p.from)}`:daysLeft(p.until)<=1?'последний день':`осталось ${daysLeft(p.until)} ${(n=>n%10===1&&n%100!==11?'день':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'дня':'дней')(daysLeft(p.until))}`;
  // счётчик мест (поля total/left из админки): «осталось 37 мест из 50» + полоска занятых
  const pl=(n,a,b,c)=>n%10===1&&n%100!==11?a:[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?b:c;
  const seatsLeft=p=>p.total?Math.max(0,Math.min(+p.total,+(p.left??p.total))):null;
  const seatsTxt=p=>{ const n=seatsLeft(p); return n===null?'':n?`осталось ${n} ${pl(n,'место','места','мест')} из ${p.total}`:'все места заняты'; };
  const seats=p=>{ const n=seatsLeft(p); if(n===null) return ''; const busy=+p.total-n;
    return `<div class="seats${n?'':' full'}"><div class="seats-top"><b>${n}</b><span>${n?pl(n,'место осталось','места осталось','мест осталось'):'мест не осталось'} из ${p.total}</span></div><div class="seats-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${busy}" aria-label="Занято мест"><i style="width:${Math.round(busy/p.total*100)}%"></i></div>${busy?`<small>уже записались ${busy} ${pl(busy,'человек','человека','человек')}</small>`:''}</div>`; };
  $('promoGrid').innerHTML=ord.map((p,i)=>{ const idx=list.indexOf(p);
    return i===0&&p.until?`<div class="promo main"><div><span class="tag">${esc(p.tag)}</span><b>${esc(p.t)}</b><p>${esc(p.d)}</p></div><div class="side">${seats(p)}<span class="left">${left(p)}</span><small>${p.from?`с ${fmt(p.from)} `:''}до ${fmt(p.until)}</small><a class="btn btn-y" href="${p.go||'#book'}" data-p="${idx}">${esc(p.btn||'Записаться')}</a></div></div>`
      :`<div class="promo"><span class="tag">${esc(p.tag)}</span><b>${esc(p.t)}</b><p>${esc(p.d)}</p>${seats(p)}${p.until?`<span class="left">${left(p)}</span>`:''}<a class="btn btn-y" href="${p.go||'#book'}" data-p="${idx}">${esc(p.btn||'Записаться')}</a></div>`; }).join('');
  // полоса над шапкой: главная акция, можно скрыть до конца визита
  if(ord.length){ const p=ord[0]; let hide=false; try{ hide=sessionStorage.getItem('pb')===p.t; }catch(e){}
    if(!hide){ $('promoBarText').textContent=seatsLeft(p)!==null?`${seatsTxt(p).replace(/^./,c=>c.toUpperCase())} — ${p.t}`:`${p.t}${p.until?' — '+left(p):''}`; $('promoBar').hidden=false; document.body.classList.add('has-pb'); }
    $('promoBarX').onclick=()=>{ $('promoBar').hidden=true; document.body.classList.remove('has-pb'); try{ sessionStorage.setItem('pb',p.t); }catch(e){} }; }
  $('promoGrid').addEventListener('click',e=>{ const a=e.target.closest('[data-p]'); if(!a) return; const p=list[+a.dataset.p]; if(p.svc) BOOK_API?.(p.svc); if(p.note) $('fNote').value=p.note; });
  $('eduGrid').innerHTML=COURSES.map(c=>`<div class="course"><b>${esc(c.t)}</b><p>${esc(c.d)}</p><ul>${(c.l||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><small>${c.time?esc(c.time)+' · ':''}${c.price?esc(c.price):'стоимость по запросу'}</small></div>`).join('');
  if($('eduPrices')) $('eduPrices').innerHTML=COURSES.filter(c=>c.price).map(c=>`<div><dt>${esc(c.t)}</dt><dd>${esc(c.price)}</dd></div>`).join('');
  $('eCourse').innerHTML=COURSES.map(c=>`<option>${esc(c.t)}</option>`).join('')+'<option>Пока не решил — нужна консультация</option>';
  $('eduForm').addEventListener('submit',async e=>{ e.preventDefault(); const m=$('eduMsg'); m.hidden=false; m.classList.remove('err');
    const bad=t=>{ m.classList.add('err'); m.innerHTML=`<span>${t}</span>`; };
    const name=$('eName').value.trim(), phone=$('ePhone').value;
    if(!name||phone.replace(/\D/g,'').length<10) return bad('Укажите имя и телефон.');
    if(!$('eOk').checked) return bad('Отметьте согласие на обработку персональных данных.');
    const r=await sendLead({type:'booking',name,phone,service:'Обучение: '+$('eCourse').value,when:'—',consent:true,website:e.target.website.value});
    if(r==='ok') window.mgGoal?.('form_edu');
    m.innerHTML=r==='fail'?'<span>Не получилось отправить — позвоните: <a href="tel:+79668020010">+7 (966) 802-00-10</a>.</span>'
      :`<span><b>Заявка принята.</b> ${r==='demo'?'Это демо-версия: на рабочем сайте заявка сразу придёт администратору.':'Перезвоним, расскажем о ближайшем наборе и стоимости.'}</span>`; });
}

/* ============ отзывы с Авито: api/avito.php раз в час кладёт свежие в api/reviews.json ============ */
async function initAvito(){
  let j; try{ const r=await fetch('api/reviews.json',{cache:'no-cache'}); if(!r.ok) return; j=await r.json(); }catch(e){ return; }
  if(j.rating&&j.count){ const r=String(j.rating).replace('.',','), n=j.count, w=n%10===1&&n%100!==11?'отзыв':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'отзыва':'отзывов';
    document.querySelectorAll('.hero-stats span:first-child, .why div:first-child').forEach(el=>{ el.innerHTML=el.closest('.why')?`<b>${r}</b><span>рейтинг на Авито, ${n} ${w}</span>`:`<b>${r}</b>на Авито · ${n} ${w}`; }); }
  const list=(j.reviews||[]).slice(0,6); if(!list.length) return;
  document.querySelector('#why .reviews').innerHTML=list.map(v=>`<figure><span class="stars" aria-label="${v.score} из 5">${'★'.repeat(v.score)}${'☆'.repeat(5-v.score)}</span><blockquote>${esc(v.text)}</blockquote><figcaption>${esc(v.name)}${v.item?' · '+esc(v.item):''} · Авито, ${new Date(v.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</figcaption></figure>`).join('');
}

/* ============ оценка визита: хорошие — на Авито и Яндекс, жалобы — лично владельцу ============ */
function initRate(){
  const box=$('rateStars'); if(!box) return; let v=0;
  const paint=n=>box.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.v<=n));
  box.addEventListener('mouseover',e=>{ const b=e.target.closest('button'); if(b) paint(+b.dataset.v); });
  box.addEventListener('mouseleave',()=>paint(v));
  box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; v=+b.dataset.v; paint(v);
    box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===b)); $('rateGood').hidden=v<4; $('rateBad').hidden=v>=4; });
  $('rateBad').addEventListener('submit',async e=>{ e.preventDefault(); const m=$('rateMsg'); m.hidden=false; m.classList.remove('err');
    const bad=t=>{ m.classList.add('err'); m.innerHTML=`<span>${t}</span>`; };
    const name=$('cName').value.trim(), phone=$('cPhone').value, text=$('cText').value.trim();
    if(!name||phone.replace(/\D/g,'').length<10) return bad('Оставьте имя и телефон — владелец перезвонит лично.');
    if(text.length<5) return bad('Опишите, пожалуйста, что случилось.');
    if(!$('cOk').checked) return bad('Отметьте согласие на обработку персональных данных.');
    const r=await sendLead({type:'complaint',name,phone,note:text,rating:v,consent:true,website:e.target.website.value});
    if(r==='ok'||r==='demo') m.innerHTML=`<span><b>Спасибо, что написали.</b> ${r==='demo'?'Это демо-версия: на рабочем сайте сообщение сразу придёт владельцу. ':'Владелец свяжется с вами в течение дня. '}</span>`;
    else bad('Не получилось отправить — позвоните: <a href="tel:+79061350011">+7 (906) 135-00-11</a>.'); });
}

/* ============ мобильное меню ============ */
// Переходы по меню: пока плавно едем к разделу, выше него догружаются 3D-окна и отзывы, и страница «растёт» —
// без поправки браузер останавливался на предыдущем разделе (например, «Сертификаты» → «Обучение»). Доводим до цели ещё раз.
/* «Ещё в студии»: калькуляторы, сертификат и обучение свёрнуты, пока их не откроют — главная читается легче */
function openFold(id){ const sec=document.getElementById(id)?.closest('.fold'); if(!sec||sec.classList.contains('open')) return;
  sec.classList.add('open'); sec.querySelector('.fold-body').hidden=false; dispatchEvent(new Event('scroll')); }
document.addEventListener('click',e=>{ const b=e.target.closest('.fold-open'); if(!b) return; const sec=b.closest('.fold'); openFold(sec.id);
  sec.querySelector('.fold-body').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); });
// цены: на телефоне раскрыта только первая группа
if(matchMedia('(max-width:760px)').matches) document.querySelectorAll('details.pgroup').forEach((d,i)=>{ if(i) d.open=false; });
function anchorFix(){
  const hh=()=>document.getElementById('top')?.offsetHeight||0;
  let timer=null;
  const go=(id,smooth)=>{ const el=document.getElementById(id); if(!el) return;
    const off=()=>el.getBoundingClientRect().top-hh()-8, y=()=>off()+scrollY;
    scrollTo({top:y(),behavior:smooth&&!reduce?'smooth':'instant'});
    // пока страница догружается, раз в 300 мс проверяем: если прокрутка встала, а раздел «уехал» — доводим без анимации
    clearInterval(timer); let last=-1, n=0;
    const stop=()=>{ clearInterval(timer); removeEventListener('wheel',stop); removeEventListener('touchstart',stop); };
    addEventListener('wheel',stop,{passive:true,once:true}); addEventListener('touchstart',stop,{passive:true,once:true});
    timer=setInterval(()=>{ n++; const still=Math.abs(scrollY-last)<2; last=scrollY;
      if(still&&Math.abs(off())>40) scrollTo({top:y(),behavior:'instant'});
      if(n>20) stop(); },300); };
  document.addEventListener('click',e=>{ const a=e.target.closest('a[href^="#"]'); if(!a||e.defaultPrevented) return; const id=a.getAttribute('href').slice(1);
    if(!id||!document.getElementById(id)) return; e.preventDefault(); openFold(id); history.pushState(null,'','#'+id); go(id,true); });
  if(location.hash.length>1){ const h=location.hash.slice(1); openFold(h); setTimeout(()=>go(h,false),300);
    // браузер сам ещё раз прыгает к якорю, когда страница догрузится (без учёта шапки) — доводим после него, если посетитель не листал
    let moved=false; const mv=()=>moved=true; addEventListener('wheel',mv,{passive:true,once:true}); addEventListener('touchstart',mv,{passive:true,once:true});
    addEventListener('load',()=>setTimeout(()=>{ if(!moved&&location.hash==='#'+h) go(h,false); },60)); }
}
anchorFix();
function initMenu(){
  const btn=$('menuBtn'), sheet=$('menu'); if(!btn) return;
  const set=o=>{ sheet.hidden=!o; btn.setAttribute('aria-expanded',String(o)); document.body.classList.toggle('menu-open',o); };
  btn.onclick=()=>set(sheet.hidden); sheet.addEventListener('click',e=>{ if(e.target.closest('a')) set(false); });
  addEventListener('keydown',e=>{ if(e.key==='Escape') set(false); });
}

/* ============ шапка ============ */
const hdr=$('top'); addEventListener('scroll',()=>hdr.classList.toggle('solid',scrollY>40),{passive:true});

/* ============ данные из админки: цены, акции, курсы (data/content.json) ============ */
let SITE_LINKS={}, ALBUMS=[];
/* ============ соцсети: ссылки из админки (вкладка «Соцсети»); пустая ссылка — кнопки нет ============ */
function initSocial(){
  const okUrl=(u,hosts)=>{ try{ const x=new URL(u); return x.protocol==='https:'&&hosts.includes(x.hostname.toLowerCase()); }catch(e){ return false; } };
  const ICON={tg:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.6 2.9c.9-.3 1.6.2 1.3 1.4z"/></svg>',
    ig:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
    max:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 3.5c-4.9 0-8.5 3.4-8.5 7.9 0 2.3 1 4.4 2.6 5.8l-.6 3.3 3.2-1.5c1 .3 2.1.5 3.3.5 4.9 0 8.5-3.5 8.5-8.1S16.9 3.5 12 3.5z"/><path d="M8.3 13.6V9.4l3.7 3 3.7-3v4.2"/></svg>'};
  const L=[['tg','Telegram',['t.me','telegram.me']],['ig','Instagram',['instagram.com','www.instagram.com']],['max','MAX',['max.ru','web.max.ru']]].filter(([k,,h])=>SITE_LINKS[k]&&okUrl(SITE_LINKS[k],h));
  if(!L.length) return;
  const html=L.map(([k,n])=>`<a class="soc ${k}" href="${esc(SITE_LINKS[k])}" target="_blank" rel="noopener">${ICON[k]}${n}</a>`).join('');
  document.querySelectorAll('[data-soc]').forEach(el=>{ el.innerHTML=html; el.hidden=false; });
  document.querySelectorAll('[data-soc-wrap]').forEach(el=>el.hidden=false);
  document.querySelectorAll('[data-ig-note]').forEach(el=>el.hidden=!SITE_LINKS.ig);
}
/* ============ галерея «Наши работы»: альбомы и фото загружают в админке (вкладка «Галерея») ============ */
function initGallery(){
  const sec=$('gallery'), grid=$('galGrid'), box=$('gbox'); if(!sec||!ALBUMS.length) return;
  sec.hidden=false; document.querySelectorAll('[data-gal-link]').forEach(a=>a.hidden=false);
  const step=matchMedia('(max-width:600px)').matches?6:8, alt=(g,a)=>g.alt||`${a.t} — работа автостудии «Мустанг»`;
  // превью и оригинал через srcset: на экранах высокой плотности браузер сам возьмёт оригинал — без мыла в плитках
  // старые превью (без tw) уменьшены одним шагом и выглядят хуже — у таких фото плитка берёт сразу оригинал
  const pic=(g,sizes,a)=>{ const dim=`alt="${esc(alt(g,a))}" loading="lazy" decoding="async" width="${+g.w||640}" height="${+g.h||480}"`;
    return +g.tw?`<img src="gallery/${esc(g.th)}" srcset="gallery/${esc(g.th)} ${+g.tw}w, gallery/${esc(g.f)} ${+g.w||2400}w" sizes="${sizes}" ${dim}>`:`<img src="gallery/${esc(g.f)}" ${dim}>`; };
  let album=null, shown=0, cur=0;
  // обложки альбомов: первое фото, название и число фото
  const covers=()=>{ album=null; $('galMore').hidden=true; $('galBack').hidden=true; grid.className='gal albums';
    grid.innerHTML=ALBUMS.map((a,i)=>`<button type="button" data-a="${i}">${pic(a.photos[0],'(max-width:600px) 50vw, (max-width:1240px) 33vw, 400px',a)}<span><b>${esc(a.t)}</b><small>${a.photos.length} фото</small></span></button>`).join(''); };
  const more=()=>{ const P=album.photos, n=Math.min(P.length,shown+step);
    grid.insertAdjacentHTML('beforeend',P.slice(shown,n).map((g,i)=>`<button type="button" data-i="${shown+i}" aria-label="${esc(g.alt||'Открыть фото')}">${pic(g,'(max-width:600px) 50vw, (max-width:900px) 33vw, 300px',album)}</button>`).join(''));
    shown=n; $('galMore').hidden=shown>=P.length; };
  const open=(i,scroll)=>{ album=ALBUMS[i]; shown=0; grid.className='gal'; grid.innerHTML=''; more();
    $('galBack').hidden=ALBUMS.length<2; $('galBack').querySelector('b').textContent=album.t;
    if(scroll) sec.scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  $('galMore').onclick=more; $('galBack').onclick=()=>{ covers(); sec.scrollIntoView({behavior:reduce?'auto':'smooth'}); };
  ALBUMS.length>1?covers():open(0);
  const show=i=>{ const P=album.photos; cur=(i+P.length)%P.length; const g=P[cur]; $('gboxImg').src='gallery/'+g.f; $('gboxImg').alt=alt(g,album);
    $('gboxCap').textContent=[album.t,g.alt].filter(Boolean).join(' · ')+`  ${cur+1} / ${P.length}`; box.querySelectorAll('.gbox-nav').forEach(b=>b.hidden=P.length<2); };
  grid.addEventListener('click',e=>{ const a=e.target.closest('[data-a]'); if(a){ open(+a.dataset.a,true); return; }
    const b=e.target.closest('[data-i]'); if(!b) return; show(+b.dataset.i); box.showModal?box.showModal():box.setAttribute('open',''); });
  box.addEventListener('click',e=>{ const b=e.target.closest('[data-g]'); if(b){ b.dataset.g==='x'?box.close():show(cur+ +b.dataset.g); return; } if(e.target===box) box.close(); });
  box.addEventListener('keydown',e=>{ if(e.key==='ArrowRight') show(cur+1); if(e.key==='ArrowLeft') show(cur-1); });
  let x0=null; box.addEventListener('touchstart',e=>{ x0=e.touches[0].clientX; },{passive:true});
  box.addEventListener('touchend',e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; if(Math.abs(dx)>50) show(cur+(dx<0?1:-1)); x0=null; });
}
async function loadContent(){
  let c=null; const get=async u=>{ const r=await fetch(u,{cache:'no-cache',signal:AbortSignal.timeout?.(2500)}); return r.ok&&/json/.test(r.headers.get('content-type')||'')?r.json():null; };
  try{ c=await get('data/content.json')||await get('data/content.default.json'); }catch(e){}
  if(c?.prices) for(const k in c.prices) if(String(c.prices[k]).trim()) PR[k]=String(c.prices[k]).trim();
  if(Array.isArray(c?.promos)) PROMOS.splice(0,PROMOS.length,...c.promos.filter(p=>p&&p.t&&!p.off));
  if(Array.isArray(c?.courses)) COURSES.splice(0,COURSES.length,...c.courses.filter(x=>x&&x.t));
  SITE_LINKS=c?.links&&typeof c.links==='object'?c.links:{};
  { const ok=g=>g&&g.f&&g.th; // альбомы из админки; старый формат — общий список фото
    const A=Array.isArray(c?.albums)?c.albums:Array.isArray(c?.gallery)?[{id:'main',t:'Наши работы',photos:c.gallery}]:[];
    ALBUMS=A.map(a=>({id:String(a.id),t:String(a.t||''),photos:(Array.isArray(a.photos)?a.photos:[]).filter(ok)})).filter(a=>a.photos.length); }
  const n=(k,d)=>+String(PR[k]||'').replace(/\D/g,'')||d;   // «по запросу» и пустые — оставляем прежнее число
  PRICE.wrap=[n('wrap_car',PRICE.wrap[0]),n('wrap_suv',PRICE.wrap[1]),n('wrap_jeep',PRICE.wrap[2])]; PRICE.ppf.full=[...PRICE.wrap];
  PRICE.ppf.anti=PRICE.ppf.anti.map(v=>n('ppf_city',v)); PRICE.ppf.front=PRICE.ppf.front.map(v=>n('ppf_std',v)); PRICE.ppf.impact=PRICE.ppf.impact.map(v=>n('ppf_max',v));
  TINT.front.price=n('tint_front',TINT.front.price); TINT.rear.price=n('tint_rear',TINT.rear.price); TINT.ws.price=n('tint_ws',TINT.ws.price);
  TINT_X.ath=n('tint_ath',TINT_X.ath); TINT_X.cham=n('tint_cham',TINT_X.cham);
  NZ.forEach(z=>{ z.p=/подар|бесплат/i.test(PR['noise_'+(z.k==='doors'?'door':z.k)]||'')?0:n('noise_'+(z.k==='doors'?'door':z.k),z.p); }); NZ_PACK.price=n('noise_pack',NZ_PACK.price);
  document.querySelectorAll('[data-pr]').forEach(el=>{ if(PR[el.dataset.pr]) el.textContent=PR[el.dataset.pr]; });
}
await loadContent();
// Привязка к домену: 3D-примерка и калькуляторы работают только на сайте студии.
// На копии сайта показываем фото и ссылку на оригинал, а адрес копии сообщаем в журнал студии.
const HOME='mustang'+'kazan.ru', HOST=location.hostname.replace(/^www\./,'');
const OWN=HOST===HOME||HOST==='lehagouz.beget.tech'||HOST==='localhost'||HOST==='127.0.0.1';
if(!OWN){
  try{ navigator.sendBeacon?.('https://'+HOME+'/api/lead.php',new Blob([JSON.stringify({type:'diag',where:'copy',why:location.href.slice(0,200),ua:navigator.userAgent.slice(0,200)})],{type:'application/json'})); }catch(e){}
  ['heroCanvas','tryCanvas','noiseCanvas','reelCanvas'].forEach(id=>{ const c=$(id); if(c) c.style.display='none'; });
  $('heroLoad')&&($('heroLoad').hidden=true);
  const img=new Image(); img.className='hero-fallback'; img.alt='Автостудия «Мустанг», Казань'; img.src='hero-fallback.webp'; $('heroCanvas')?.after(img);
  const b=document.createElement('div'); b.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:999;padding:14px 18px;background:#F5C21B;color:#111;font:600 15px/1.4 system-ui,sans-serif;text-align:center';
  b.innerHTML='Это копия сайта. Настоящий сайт автостудии «Мустанг» — <a style="color:#111" href="https://'+HOME+'">'+HOME+'</a>'; document.body.append(b);
}
initBooking(); initGift(); initMenu(); initServices(); initRate(); initPromoEdu(); initAvito(); initSocial(); initGallery();
// 3D-бокс запускаем, когда страница уже показана: после загрузки и в свободную минуту браузера
// (или сразу при первом касании/скролле). До этого на месте сцены — фото-заставка.
if(OWN){ let go=false; const ev=['pointerdown','keydown','touchstart','scroll'];
  const start=()=>{ if(go) return; go=true; ev.forEach(e=>removeEventListener(e,start)); initHero(); };
  ev.forEach(e=>addEventListener(e,start,{passive:true}));
  const idle=()=>'requestIdleCallback' in window?requestIdleCallback(start,{timeout:1500}):setTimeout(start,300);
  document.readyState==='complete'?idle():addEventListener('load',idle,{once:true});
  setTimeout(start,4000); }
// Второе 3D-окно создаём, только когда посетитель подъезжает к примерке — первый экран грузится вдвое быстрее
(()=>{ const el=$('tryon'); let done=false; const chk=()=>{ if(done) return; const r=el.getBoundingClientRect(); if(r.top<innerHeight*1.6){ done=true; removeEventListener('scroll',chk); OWN&&initTryon(); } };
  addEventListener('scroll',chk,{passive:true}); chk(); addEventListener('hashchange',chk); })();
(()=>{ const el=$('noiseCanvas'); if(!el) return; let done=false; const chk=()=>{ if(done||!el.offsetParent) return; if(el.getBoundingClientRect().top<innerHeight*1.6){ done=true; removeEventListener('scroll',chk); OWN&&initNoise(); } };
  addEventListener('scroll',chk,{passive:true}); chk(); addEventListener('hashchange',chk); })();
(()=>{ const el=$('blCanvas'); if(!el) return; let done=false; const chk=()=>{ if(done||!el.offsetParent) return; if(el.getBoundingClientRect().top<innerHeight*1.6){ done=true; removeEventListener('scroll',chk); OWN&&initBiled(); } };
  addEventListener('scroll',chk,{passive:true}); chk(); addEventListener('hashchange',chk); })();
// витрину тоже создаём по мере прокрутки; на телефоне она скрыта (display:none, top=0) — модель не качаем
(()=>{ const el=$('reelCanvas'); if(!el) return; let done=false; const chk=()=>{ if(done||!el.getClientRects().length) return; if(el.getBoundingClientRect().top<innerHeight*1.8){ done=true; removeEventListener('scroll',chk); OWN&&initReel(); } };
  addEventListener('scroll',chk,{passive:true}); chk(); })();
