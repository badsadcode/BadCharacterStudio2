import './style.css';
import { App } from './ui/app';

const app = new App(document.getElementById('app')!);
(window as any).studio = app.api();
