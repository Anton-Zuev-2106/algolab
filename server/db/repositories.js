export class Repository {
  constructor(db){this.db=db;}
  catalog(){return this.db.prepare('SELECT a.id,a.name,a.category_id AS category,a.description,a.complexity,a.version,c.source AS code FROM Algorithm a JOIN AlgorithmCode c ON c.algorithm_id=a.id').all();}
  user(login){return this.db.prepare('SELECT * FROM User WHERE login=?').get(login);}
  createUser(login,hash,role='user'){
    this.db.exec('BEGIN');
    try{const id=Number(this.db.prepare('INSERT INTO User(login,password_hash,role) VALUES (?,?,?)').run(login,hash,role).lastInsertRowid);this.db.prepare('INSERT INTO UserSettings(user_id) VALUES (?)').run(id);this.db.exec('COMMIT');return {id,login,role};}
    catch(e){this.db.exec('ROLLBACK');throw e;}
  }
  saveSession(userId,dto,steps){
    this.db.exec('BEGIN');
    try{
      const dataId=Number(this.db.prepare('INSERT INTO DataSet(user_id,values_json) VALUES (?,?)').run(userId,JSON.stringify(dto.values)).lastInsertRowid);
      const id=Number(this.db.prepare('INSERT INTO VisualizationSession(user_id,algorithm_id,dataset_id,algorithm_version,step_index,target,delay,title) VALUES (?,?,?,?,?,?,?,?)').run(userId,dto.algorithmId,dataId,dto.version,dto.stepIndex,dto.target,dto.delay,dto.title).lastInsertRowid);
      const stmt=this.db.prepare('INSERT INTO AlgorithmStep(session_id,action_type_id,step_number,payload) VALUES (?,?,?,?)');
      steps.forEach((s,i)=>stmt.run(id,s.type,i+1,JSON.stringify(s)));
      this.db.prepare('UPDATE UserSettings SET speed=? WHERE user_id=?').run(dto.delay,userId);
      this.db.exec('COMMIT');return {id};
    }catch(e){this.db.exec('ROLLBACK');throw e;}
  }
  listSessions(userId){return this.db.prepare('SELECT id,title,algorithm_id AS algorithmId,step_index AS stepIndex,created_at AS createdAt FROM VisualizationSession WHERE user_id=? ORDER BY id DESC LIMIT 100').all(userId);}
  getSession(id,userId){
    const row=this.db.prepare('SELECT s.*,d.values_json FROM VisualizationSession s JOIN DataSet d ON d.id=s.dataset_id WHERE s.id=? AND s.user_id=?').get(id,userId);
    return row && {id:row.id,title:row.title,algorithmId:row.algorithm_id,version:row.algorithm_version,values:JSON.parse(row.values_json),target:row.target,stepIndex:row.step_index,delay:row.delay};
  }
  updateAlgorithm(id,name,description){return this.db.prepare('UPDATE Algorithm SET name=?,description=? WHERE id=?').run(name,description,id).changes;}
}
