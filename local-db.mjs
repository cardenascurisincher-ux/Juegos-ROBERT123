import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
export function database(){
  const db=new DatabaseSync(':memory:');
  for(const name of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+name,'utf8'));
  return {prepare(sql){
    const statement=db.prepare(sql);
    return {bind(...values){return {
      first: async()=>statement.get(...values)??null,
      all: async()=>({results:statement.all(...values)}),
      run: async()=>({meta:statement.run(...values)})
    }}}
  }};
}
