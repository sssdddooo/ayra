import { filterTransactions, listTotals, emptyFilter, activeCount } from "../lib/filters";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,date:string,x:any={})=>({id,type,amount,category:"Кафе",accountId:"a",date,...x});
const s:any={accounts:[{id:"a",name:"Карта"},{id:"b",name:"Нал"}],transactions:[
 tx("1","expense",250,"2026-12-10"), tx("2","income",1000,"2026-12-01",{category:"Зарплата"}), tx("3","transfer",500,"2026-12-05",{toAccountId:"b",category:"Перевод"}),
 tx("4","expense",1200.5,"2026-11-20",{accountId:"b",category:"Продукты",note:"Ашан"}), tx("5","expense",99,"2026-12-20",{note:"будущая"})]};
const title=(t:any)=>t.note||t.category;
let ok=0,bad=0; const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const ids=(f:any)=>filterTransactions(s,{...emptyFilter(T),...f},title,T).map((t:any)=>t.id).join(",");
eq("month", ids({}), "1,2,3,5");
eq("acct b", ids({account:"b"}), "3");
eq("acct b all", ids({account:"b",period:"all"}), "3,4");
eq("cat", ids({category:"Продукты",period:"all"}), "4");
eq("cat excludes transfer", ids({category:"Перевод"}), "");
eq("query all dates", ids({query:"ашан"}), "4");
eq("query amount", ids({query:"1 200,50"}), "4");
eq("query week respected", ids({query:"ашан",period:"week"}), "");
eq("week", ids({period:"week"}), "1,3");
eq("custom", ids({period:"custom",from:"2026-11-15",to:"2026-12-02"}), "2,4");
eq("custom swapped", ids({period:"custom",from:"2026-12-02",to:"2026-11-15"}), "2,4");
const tot=listTotals(filterTransactions(s,emptyFilter(T),title,T),T);
eq("totals", tot, {income:1000,expense:250,net:750,planned:1});
eq("count", activeCount({...emptyFilter(T),account:"a",period:"week"}), 2);
console.log({ok,bad});
if (bad) process.exit(1);
