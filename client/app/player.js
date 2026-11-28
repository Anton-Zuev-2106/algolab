import {initialStep,terminalTypes} from './state.js';
export class Player {
  constructor(onChange, clock={setTimeout:(fn,delay)=>globalThis.setTimeout(fn,delay),clearTimeout:id=>globalThis.clearTimeout(id)}) {
    this.onChange=onChange;this.clock=clock;this.delay=500;this.runId=0;this.timer=null;this.status='idle';this.stepIndex=0;this.originalArray=[];this.history=[];
  }
  emit(){this.onChange?.(this);}
  cancel(){this.clock.clearTimeout(this.timer);this.timer=null;this.runId++;}
  load(values,factory){this.cancel();this.originalArray=[...values];this.factory=factory;this.iterator=factory();this.history=[];this.stepIndex=0;this.currentStep=initialStep(values);this.status='idle';this.emit();}
  advance(){
    if(!this.iterator || this.status==='completed') return;
    const {value,done}=this.iterator.next();
    if(!done){this.currentStep=value;this.stepIndex++;this.history.push(value);}
    if(done || terminalTypes.has(value?.type)){this.status='completed';this.cancel();}
    this.emit();
  }
  next(){this.pause(false);if(this.status==='completed')return;this.status='paused';this.advance();}
  play(){
    if(!this.iterator || this.status==='running' || this.status==='completed') return;
    this.cancel();this.status='running';this.advance();
    if(this.status==='running')this.schedule();
  }
  schedule(){const token=this.runId;this.timer=this.clock.setTimeout(()=>{if(token!==this.runId || this.status!=='running')return;this.advance();if(this.status==='running')this.schedule();},this.delay);}
  pause(notify=true){if(this.status==='running'){this.cancel();this.status='paused';if(notify)this.emit();}}
  reset(){if(this.factory)this.load(this.originalArray,this.factory);}
  setDelay(value){if(!Number.isFinite(value) || value<20 || value>2000)throw new Error('Недопустимая задержка.');this.delay=value;if(this.status==='running'){this.cancel();this.schedule();}this.emit();}
  restore(values,factory,count){
    if(!Number.isInteger(count)||count<0||count>21000)throw new Error('Повреждённая позиция сеанса.');
    const callback=this.onChange;this.onChange=null;
    try{this.load(values,factory);for(let i=0;i<count;i++){if(this.status==='completed')throw new Error('Позиция превышает длину алгоритма.');this.status='paused';this.advance();}}
    finally{this.onChange=callback;this.emit();}
  }
}
