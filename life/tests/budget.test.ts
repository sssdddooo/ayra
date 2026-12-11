import { dailyBudget, monthTotals, accountBalance, upcoming, recurringStatus, payRecurring } from "../lib/finance";
const T = "2026-12-11";
const base: any = { accounts:[{id:"a",name:"Карта",start:1000,video:0}], savings:[], recurring:[], transactions:[], budgets:[], currency:"₽" };
const tx = (id:string,type:string,amount:number,date:string,extra:any={}) => ({id,type,amount,category:"Кафе",accountId:"a",date,...extra});
let ok=0, bad=0; const eq=(n:string,a:any,b:any)=>{ if(JSON.stringify(a)===JSON.stringify(b)) ok++; else {bad++; console.log("FAIL",n,a,"≠",b);} };
// E2: future income not in totals/balance
const s1 = {...base, transactions:[tx("1","income",50000,"2026-12-01"), tx("2","income",30000,"2026-12-25"), tx("3","expense",0.1,"2026-12-05"), tx("4","expense",0.2,"2026-12-06")]};
eq("totals", monthTotals(s1,"2026-12",T), {income:50000,expense:0.3});
eq("balance", accountBalance(s1,"a",T), 50999.7);
// daily budget: income 50000 + planned 30000 - expense .3 → free 79999.7, days left 21
const b = dailyBudget(s1, T);
eq("free", b.free, 79999.7); eq("days", b.daysLeft, 21); eq("limit", b.limit, 3809.5); eq("plannedInc", b.plannedIncome, 30000);
// spent today
const s2 = {...s1, transactions:[...s1.transactions, tx("5","expense",500,T), tx("6","transfer",1000,T,{toAccountId:"b"})]};
const b2 = dailyBudget(s2,T); eq("spent", b2.spentToday, 500); eq("left", b2.leftToday, 3309.5); eq("free same", b2.free, 79999.7);
// pace: 0.3 over 10 days → 0.03; forecast = free-500-0.03*20
eq("forecast", b2.forecast, 79499.1);
// recurring paid tx excluded from pace
const s3 = {...base, transactions:[tx("1","income",10000,"2026-12-01"), tx("2","expense",1000,"2026-12-02",{recurringId:"r"}), tx("3","expense",1000,"2026-12-03")]};
eq("pace", dailyBudget(s3,T).pace, 100);
// E3: recurring created today with day 8 → not overdue, next month
const r = {id:"r",name:"Музыка",type:"expense",amount:299,category:"Подписки",accountId:"a",day:8,paid:[],createdAt:T};
const s4 = {...base, recurring:[r]};
eq("e3 upcoming", upcoming(s4,0).filter(u=>u.overdue).length, 0);
eq("e3 status", recurringStatus(r as any,T), {m:"2027-01",date:"2027-01-08",paid:false,overdue:false});
eq("e3 not planned", dailyBudget(s4,T).plannedExpense, 0);
// old recurring without createdAt still overdue
const r2 = {...r, createdAt: undefined};
eq("legacy overdue", upcoming({...base, recurring:[r2]},0).filter(u=>u.overdue).length, 1);
eq("legacy planned", dailyBudget({...base, recurring:[r2], transactions:[tx("1","income",1000,"2026-12-01")]},T).plannedExpense, 299);
// payRecurring sets recurringId
eq("recId", payRecurring(s4 as any, r as any, "2027-01", "x").transactions[0].recurringId, "r");
// no base
eq("nobase", dailyBudget(base,T).hasBase, false);
// overspend
const s5 = {...base, transactions:[tx("1","income",1000,"2026-12-01"), tx("2","expense",2000,"2026-12-02")]};
const b5=dailyBudget(s5,T); eq("neg free", b5.free, -1000); eq("limit0", b5.limit, 0);
// last day of month
eq("lastday days", dailyBudget(s1,"2026-12-31").daysLeft, 1);
console.log({ok,bad});
// one-off excluded: 5 small (100) + rent 30000 over 10 days → pace = 500/10 = 50
const s6 = {...base, transactions:[tx("i","income",90000,"2026-12-01"), ...[1,2,3,4,5].map(d=>tx("e"+d,"expense",100,`2026-12-0${d}`)), tx("rent","expense",30000,"2026-12-06")]};
eq("oneoff pace", dailyBudget(s6,T).pace, 50); eq("oneoff still spent", dailyBudget(s6,T).free, 59500);
console.log({ok,bad});
import { comparePeriods, averageMonths, monthStats, deltaPct } from "../lib/analytics";
{
const st:any={...base, transactions:[
 tx("a1","income",1000,"2026-11-03"), tx("a2","expense",300,"2026-11-05"), tx("a3","expense",700,"2026-11-20"),
 tx("b1","income",2000,"2026-12-02"), tx("b2","expense",100,"2026-12-04"), tx("b3","transfer",999,"2026-12-04",{toAccountId:"x"}), tx("b4","expense",50,"2026-12-25"),
 tx("c1","expense",900,"2026-10-10")]};
const c=comparePeriods(st,"2026-12",T);
eq("cmp now", [c.now.income,c.now.expense], [2000,100]);
eq("cmp before same days", [c.before.income,c.before.expense], [1000,300]);
const c2=comparePeriods(st,"2026-11",T);
eq("cmp past full", [c2.now.expense,c2.before.expense], [1000,900]);
eq("avg", averageMonths(st,"2026-12"), {months:2,income:500,expense:950});
const ms=monthStats(st,"2026-12",T); eq("perDay", ms.perDay, 9.09); eq("rate", ms.rate, 95);
eq("delta", [deltaPct(150,100),deltaPct(5,0)], [50,null]);
eq("31 vs 30", comparePeriods(st,"2026-12","2026-12-31").before.expense, 1000);
console.log({ok,bad});
}
if (bad) process.exit(1);
