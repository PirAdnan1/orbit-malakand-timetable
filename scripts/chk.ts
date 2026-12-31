import './env';
import { withState } from '../lib/state';
import * as E from '../lib/engine';
import * as H from '../lib/helpers';
import { pool } from '../db';
(async()=>{ await withState((S)=>{const v=E.validateAll();console.log('hard',v.hard.map((h:any)=>H.hardMsg(h)));console.log('soft',v.soft.length,'sections',S.sections.length)},{save:false}); await pool.end()})();
