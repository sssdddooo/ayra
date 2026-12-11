import { answer, parseRange, parseCategories } from "../lib/intelligence";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,date:string,cat:string,x:any={})=>({id,type,amount,category:cat,accountId:"card",date,...x});
const s:any={currency:"₽",accounts:[{id:"card",name:"Карта",start:1000,video:0},{id:"cash",name:"Наличные",start:0,video:1}],
 savings:[{id:"g",name:"Отпуск",target:100000}],budgets:[],
 recurring:[{id:"r",name:"Интернет",type:"expense",amount:700,category:"Связь",accountId:"card",day:13,paid:[]}],
 transactions:[tx("1","income",90000,"2026-12-01","Зарплата"),tx("2","expense",1200.5,"2026-12-03","Продукты"),tx("3","expense",800,"2026-12-10","Кафе",{note:"Суши"}),
 tx("4","expense",30000,"2026-11-06","Жильё",{note:"Аренда"}),tx("5","expense",500,"2026-11-05","Кафе"),tx("6","transfer",20000,"2026-12-05","Перевод",{goalId:"g"}),
 tx("7","expense",5000,"2026-12-20","Продукты"),tx("8","income",80000,"2026-11-01","Зарплата"),tx("9","expense",300,T,"Транспорт")]};
let ok=0,bad=0;
const has=(q:string,sub:string|RegExp)=>{const a=answer(q,s,T);const t=(a.text+" "+(a.lines??[]).map(l=>l.label+" "+l.value).join(" ")).replace(/[\u00a0\u202f]/g," ");const r=typeof sub==="string"?t.includes(sub):sub.test(t); if(r)ok++;else{bad++;console.log("FAIL",q,"→",t,"expected",sub)}};
has("Сколько я потратил на еду в этом месяце?","2 000,50"); // 1200.5+800, future 5000 excluded
has("сколько потратил на кафе в прошлом месяце","500");
has("Сколько заработал в прошлом месяце?","80 000");
has("Какие платежи скоро?","Интернет");
has("сколько у меня денег","Всего");
has("сколько на карте","На счёте «Карта»");
has("сколько в копилках","20 000");
has("сколько на отпуск","Отпуск");
has("на что больше всего трачу","Продукты");
has("самая большая трата за ноябрь","30 000");
has("сравни с прошлым месяцем",/больше|меньше/);
has("сколько потратил сегодня","300");
has("сколько потратил вчера","800"); has("сколько потратил позавчера","не было");
has("хватит ли денег до конца месяца",/останется|не хватит/);
has("кофе 250","Похоже на запись");
const u=answer("какая погода",s,T); if(u.unknown) ok++; else {bad++;console.log("FAIL unknown",u.text)}
const r=parseRange(" за май ",T); if(r.from==="2026-05-01"&&r.to==="2026-05-31") ok++; else {bad++;console.log("FAIL may",r)}
const r2=parseRange(" на прошлой неделе ",T); if(r2.from==="2026-11-30"&&r2.to==="2026-12-06") ok++; else {bad++;console.log("FAIL week",r2)}
const c=parseCategories(" на такси и метро "); if(c.join()==="Транспорт") ok++; else {bad++;console.log("FAIL cat",c)}
console.log({ok,bad});
if (bad) process.exit(1);
