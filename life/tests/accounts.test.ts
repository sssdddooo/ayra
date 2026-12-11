import { deleteAccountMove, deleteAccountDrop, accountKind } from "../lib/accounts";
import { capital, accountBalance, goalSaved } from "../lib/finance";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,x:any={})=>({id,type,amount,category:"Кафе",accountId:"a",date:"2026-12-05",...x});
const s:any={accounts:[{id:"a",name:"Карта",start:1000.1,video:0},{id:"b",name:"Нал",start:500,video:1}],savings:[{id:"g",name:"Отпуск",target:9}],
 recurring:[{id:"r",accountId:"a"}],budgets:[],
 transactions:[tx("1","expense",200.2),tx("2","income",300),tx("3","transfer",100,{toAccountId:"b"}),tx("4","transfer",250,{goalId:"g"}),tx("5","transfer",50,{accountId:"",goalId:"g",toAccountId:"a"}),tx("6","expense",10,{accountId:"b"}),tx("7","transfer",40,{accountId:"b",toAccountId:"a"})]};
let ok=0,bad=0;const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const cap0=capital(s,T), g0=goalSaved(s,"g",T), b0=accountBalance(s,"b",T), a0=accountBalance(s,"a",T);
const m=deleteAccountMove(s,"a","b");
eq("move capital same", capital(m,T), cap0);
eq("move goal same", goalSaved(m,"g",T), g0);
eq("move b = a+b", accountBalance(m,"b",T), Math.round((a0+b0)*100)/100);
eq("move recurring", m.recurring[0].accountId, "b");
eq("move self transfers dropped", m.transactions.some((t:any)=>t.id==="3"||t.id==="7"), false);
const d=deleteAccountDrop(s,"a");
eq("drop goal same", goalSaved(d,"g",T), g0);
eq("drop b same", accountBalance(d,"b",T), b0);
eq("drop capital minus a", capital(d,T), Math.round((cap0-a0)*100)/100);
eq("drop recurring", d.recurring.length, 0);
eq("kind", [accountKind({name:"Наличные"}),accountKind({name:"Накопительный"}),accountKind({name:"Тинькофф"}),accountKind({name:"x",kind:"other"})],["cash","savings","card","other"]);
console.log({ok,bad});
if (bad) process.exit(1);
