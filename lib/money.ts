export type SplitInput = { id: string; weight?: number; exact?: number };
export function splitAmount(total: number, people: SplitInput[], mode: "equal"|"exact" = "equal") {
  if (!Number.isFinite(total) || total < 0 || !people.length) throw new Error("Invalid amount or participants");
  const cents = Math.round(total * 100);
  if (mode === "exact") {
    const rows = people.map(p => ({ userId:p.id, cents:Math.round((p.exact ?? 0)*100) }));
    if (rows.reduce((s,x)=>s+x.cents,0) !== cents) throw new Error("Exact shares must add up to the expense total");
    return rows.map(x=>({userId:x.userId, amount:x.cents/100}));
  }
  const base = Math.floor(cents / people.length), remainder = cents % people.length;
  return people.map((p,i)=>({userId:p.id, amount:(base+(i<remainder?1:0))/100}));
}
export function simplifyDebts(balances: {userId:string; name:string; balance:number}[]) {
  const creditors = balances.filter(x=>x.balance>0.004).map(x=>({...x, cents:Math.round(x.balance*100)})).sort((a,b)=>b.cents-a.cents);
  const debtors = balances.filter(x=>x.balance< -0.004).map(x=>({...x, cents:Math.round(-x.balance*100)})).sort((a,b)=>b.cents-a.cents);
  const result:{from:string;fromName:string;to:string;toName:string;amount:number}[]=[];
  let i=0,j=0;
  while(i<debtors.length && j<creditors.length){
    const amount=Math.min(debtors[i].cents,creditors[j].cents);
    if(amount>0) result.push({from:debtors[i].userId,fromName:debtors[i].name,to:creditors[j].userId,toName:creditors[j].name,amount:amount/100});
    debtors[i].cents-=amount; creditors[j].cents-=amount;
    if(debtors[i].cents===0)i++; if(creditors[j].cents===0)j++;
  }
  return result;
}
