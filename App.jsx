// Mengimpor useState dan BrowserRouter untuk menghubungkan Header dengan slide-over sheet di Beranda
import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AccountProvider } from './context/AccountContext';
import { CartProvider } from './context/CartContext';
import Header from './components/Header';
import Home from './pages/Home';
import MotifDetail from './pages/MotifDetail';
import RegisterPage from './pages/RegisterPage';
import OrderPage from './pages/OrderPage';
import ConfirmPage from './pages/ConfirmPage';
import ReceiptPage from './pages/ReceiptPage';
import NotFound from './pages/NotFound';

export default function App() {
  const [sheet, setSheet] = useState(null);

  return (
    <AccountProvider>
      <CartProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <div className="flex min-h-screen flex-col bg-white text-[#141414]">
            <Header onOpenSheet={setSheet} />

            <main className="flex-1">
              <Routes>
                <Route
                  path="/"
                  element={
                    <Home
                      mode="home"
                      sheet={sheet}
                      onOpenSheet={setSheet}
                      onCloseSheet={() => setSheet(null)}
                    />
                  }
                />
                <Route
                  path="/koleksi"
                  element={
                    <Home
                      mode="koleksi"
                      sheet={sheet}
                      onOpenSheet={setSheet}
                      onCloseSheet={() => setSheet(null)}
                    />
                  }
                />
                <Route path="/motif/:id" element={<MotifDetail />} />
                <Route path="/daftar" element={<RegisterPage />} />
                <Route path="/pesan" element={<OrderPage />} />
                <Route path="/konfirmasi" element={<ConfirmPage />} />
                <Route path="/pesanan/:id" element={<ReceiptPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AccountProvider>
  );
}
