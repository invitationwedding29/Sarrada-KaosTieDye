// Mengimpor StrictMode untuk membantu mendeteksi potensi masalah selama pengembangan React
import { StrictMode } from 'react';
// Mengimpor createRoot dari react-dom/client untuk merender aplikasi ke DOM
import { createRoot } from 'react-dom/client';
// Mengimpor komponen utama App
import App from './App';
// Mengimpor stylesheet global beserta variabel warna dan Tailwind CSS
import './styles/index.css';

// Merender komponen App ke elemen HTML dengan id="root"
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
