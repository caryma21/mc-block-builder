import './styles/app.css';
import { AppController } from './ui/appController';

const appRoot = document.getElementById('app');
if (appRoot) {
  new AppController(appRoot);
}
