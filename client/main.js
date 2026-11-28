import {AppController} from './app/controller.js';
const application=new AppController();
application.init().catch(error=>{document.getElementById('notice').hidden=false;document.getElementById('notice').textContent='Ошибка запуска: '+error.message;});
