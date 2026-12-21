// Store only problem IDs. Keep personal checkmarks separate from graded results.
export function practiceDays(account:string){
 const offset=330*60000;
 const now=new Date(Date.now()+offset);
 const monday=(now.getUTCDay()+6)%7;
 const week=new Set<string>();
 const days=Array.from({length:7},(_,n)=>{
   const day=new Date(now.getTime()-n*86400000).toISOString().slice(0,10);
   const key='codevia.practice.'+account+'.'+day;
   let ids:string[]=[];
   try{
     const value=JSON.parse(localStorage.getItem(key)||'[]');
     if(Array.isArray(value))ids=value.filter(id=>typeof id==='string');
   }catch{/* Private browsing may restrict storage. */}
   if(n<=monday)ids.forEach(id=>week.add(id));
   return {day,key,ids,problems:ids.length};
 });
 return {key:days[0].key,today:days[0].ids,week:week.size,days:days.reverse()};
}
