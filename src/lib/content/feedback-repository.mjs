import pg from 'pg';
import {createHash} from 'node:crypto';
const key=Symbol.for('infirals.content-feedback.pools.v1');
const pools=globalThis[key]??=new Map();
const answer=value=>value===1?'yes':value===0?'no':null;
export class FeedbackRepository {
  constructor(connectionString,ca) {
    const url=new URL(connectionString);
    const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    for(const key of [...url.searchParams.keys()])if(key.toLowerCase().startsWith('ssl')||key==='uselibpqcompat')url.searchParams.delete(key);
    const poolKey=createHash('sha256').update(connectionString+'\0'+(ca??'')).digest('hex');
    let pool=pools.get(poolKey);
    if(!pool){
      pool=new pg.Pool({connectionString:url.toString(),ssl:local?false:{rejectUnauthorized:true,...(ca?{ca:ca.replaceAll('\\n','\n')}:{})},max:2,connectionTimeoutMillis:5000,idleTimeoutMillis:5000,statement_timeout:5000});
      pool.on('error',()=>{});pools.set(poolKey,pool);
    }
    this.pool=pool;this.key=poolKey;
  }
  async read(article,voter) {
    const result=await this.query('select content_feedback.read_vote($1,$2) as answer',[article,voter]);
    return answer(result.rows[0].answer);
  }
  async save(article,voter,value) {
    const result=await this.query('select content_feedback.save_vote($1,$2,$3::smallint) as answer',[article,voter,value==='yes'?1:value==='no'?0:null]);
    return answer(result.rows[0].answer);
  }
  async close() {pools.delete(this.key);await this.pool.end();}
  async query(sql,values) {
    const db=await this.pool.connect();let broken=false;
    try {await db.query('begin');await db.query('set local role content_feedback_writer');const result=await db.query(sql,values);await db.query('commit');return result;}
    catch(error){await db.query('rollback').catch(()=>{broken=true;});throw error;}
    finally{db.release(broken);}
  }
}
