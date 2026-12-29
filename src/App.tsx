import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { CartProvider } from './context/CartContext';
import { StaffAuthProvider } from './context/StaffAuthContext';
import { DirectoryPage } from './pages/DirectoryPage';
import { CustomerOrderPage } from './pages/CustomerOrderPage';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <StaffAuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<DirectoryPage />} />
            <Route path="/t/:token" element={<CustomerOrderPage />} />
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route path="/staff" element={<StaffDashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                background: '#1F1F1D',
                color: '#FAF8F5',
                border: '1px solid #383834',
                fontFamily: '"DM Sans", sans-serif',
                fontSize: '13px',
              },
            }}
          />
        </BrowserRouter>
      </CartProvider>
    </StaffAuthProvider>
  );
}
