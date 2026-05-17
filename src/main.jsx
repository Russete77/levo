import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/globals.css';
import './styles/components.css';
import './lib/image-slot.js';
import './i18n.js';
import App from './App.jsx';

createRoot(document.getElementById('app')).render(<App />);
