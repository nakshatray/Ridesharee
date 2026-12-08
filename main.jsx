import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import axios from 'axios'
import './index.css'
import App from './App.jsx'

// Intercept all axios requests to replace localhost:9000 with the active hostname or 127.0.0.1
// This handles cases where Windows resolves localhost to IPv6 ::1, but the FastAPI backend binds to IPv4 127.0.0.1
axios.interceptors.request.use((config) => {
  if (config.url && config.url.startsWith('http://localhost:9000')) {
    const backendHost = window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname;
    const backendPort = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) ? ':9000' : '';
    config.url = config.url.replace('http://localhost:9000', `${window.location.protocol}//${backendHost}${backendPort}`);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

