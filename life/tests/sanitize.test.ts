import { sanitizeState } from "../lib/sanitize";
const D:any={version:1,accounts:[{id:"cash",name:"Наличные",start:0,video:2}],transactions:[],recurring:[],savings:[],budgets:[],folders:[{id:"docs",name:"Д",files:[]}],currency:"₽",tasks:[],goals:[]};
let ok=0,bad=0;const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const th=(n:string,f:()=>void)=>{try{f();bad++;console.log("FAIL no throw",n)}catch{ok++}};
th("not obj",()=>sanitizeState(null,D)); th("array",()=>sanitizeState([],D)); th("v2",()=>sanitizeState({version:2},D));
const raw={version:1,tasks:[{id:"t"}],accounts:[{id:"a",name:"Карта",start:"x"},{name:"bad"}],
 transactions:[{id:"1",type:"expense",amount:10.005,date:"2026-12-01",accountId:"a",category:"Кафе"},{id:"2",type:"expense",amount:-5,date:"2026-12-01",accountId:"a",category:"Кафе"},{id:"3",type:"weird",amount:5,date:"2026-12-01",accountId:"a",category:"x"},{id:"4",type:"income",amount:5,date:"12/01/2026",accountId:"a",category:"x"},{id:"5",type:"transfer",amount:7,date:"2026-12-02",accountId:"",goalId:"g",toAccountId:"a",category:"Перевод"}],
 recurring:[{id:"r",name:"Сеть",type:"expense",amount:700,day:40,accountId:"a",paid:["2026-11",5]}],savings:[{id:"g",name:"Отпуск",target:"1"}],budgets:[{category:"Кафе",limit:0}],currency:"<script>alert(1)</script>"};
const {state,report}=sanitizeState(raw,D);
eq("accounts", state.accounts.map((a:any)=>[a.id,a.start]), [["a",0]]);
eq("tx", state.transactions.map((t:any)=>t.id+":"+t.amount), ["1:10.01","5:7"]);
eq("rec", [state.recurring[0].day, state.recurring[0].paid], [31,["2026-11"]]);
eq("savings dropped", state.savings.length, 0);
eq("budget dropped", state.budgets.length, 0);
eq("currency", state.currency, "₽");
eq("tasks kept", (state as any).tasks, [{id:"t"}]);
eq("report", report, {transactions:2,dropped:6});
eq("empty accounts → defaults", sanitizeState({version:1},D).state.accounts[0].id, "cash");
console.log({ok,bad});
if (bad) process.exit(1);
