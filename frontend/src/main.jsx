import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
// StrictMode jaan boojh kar nahi: verify link do baar call hota
createRoot(document.getElementById('root')).render(<App />);
