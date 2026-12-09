import { BrowserRouter, Route, Routes } from "react-router";

import HomePage from "../features/HomePage/page/HomePage";
import LoginPage from "../features/Login/page/loginpage";
import RegisterPage from "../features/CustomerRegistration/page/RegisterPage";
import ArtisanRegisterPage from "../features/ArtisanRegistration/page/ArtisanRegisterPage";
import Navbar from "../features/Navbar/component/Navbar";

import AdminLayout from "../features/admain/Layout";
import Verification from "../features/admain/Artisan/component/Verification";
import SpecialtiesPage from "../features/admain/specialties/page/SpecialtiesPage";
import AdminOrdersPage from "../features/admain/orders/pages/AdminOrdersPage";
import AdminOrderDetailsPage from "../features/admain/orders/pages/AdminOrderDetailsPage";

import RegisterSwitch from "../features/CustomerRegistration/switch/Switch";

import CustomerLayout from "../features/Cutomer/Layout";
import CustomerDashboard from "../features/Cutomer/dashboard/component/dashbord";
import CreateServiceRequestPage from "../features/Cutomer/AddRequest/page/CreateServiceRequestPage";
import AddressesPage from "../features/Cutomer/AddAddress/page/AddressesPage";
import WalletPage from "../features/Cutomer/Wallet/page/WalletPage";
import TransactionsPage from "../features/Cutomer/Wallet/page/TransactionsPage";
import TopUpPage from "../features/Cutomer/Wallet/page/TopUpPage";
import OrderRequests from "../features/Cutomer/MyRequests/pages/OrdersPage";
import OrderDetailsRequests from "../features/Cutomer/MyRequests/pages/OrderDetailsPage";

import ArtisanLayout from "../features/Artisan/layout";
import ArtisanDashboard from "../features/Artisan/Dashboard/ArtisanDashboard";
import AvailableRequestsPage from "../features/Artisan/offers/pages/AvailableRequestsPage";
import PendingOffersPage from "../features/Artisan/offers/pages/PendingOffersPage";
import AcceptedOffersPage from "../features/Artisan/offers/pages/AcceptedOffersPage";
import AdminUsersPage from "../features/admain/Users/pages/AdminUsersPage";
import AdminUserDetailsPage from "../features/admain/Users/pages/AdminUserDetailsPage";
import AccountPage from "../features/Account/pages/AccountPage";
function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* Public Routes */}
        <Route path="" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/switch" element={<RegisterSwitch />} />
        <Route path="/Register" element={<RegisterPage />} />
        <Route path="/register-artisan" element={<ArtisanRegisterPage />} />
 
        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Verification />} />
          <Route path="verification" element={<Verification />} />
          <Route path="profile" element={<AccountPage />} />
          <Route path="specialties" element={<SpecialtiesPage />} />
           <Route path="users" element={<AdminUsersPage />} />
           <Route path="users/:userId" element={<AdminUserDetailsPage/>} />
          <Route path="orders" element={<AdminOrdersPage />} />

          <Route
            path="orders/:orderId"
            element={<AdminOrderDetailsPage />}
          />
        </Route>

        {/* Customer Routes */}
        <Route path="/Customer" element={<CustomerLayout />}>
          <Route index element={<CustomerDashboard />} />
          <Route path="profile" element={<AccountPage />} />

          <Route path="wallet" element={<WalletPage />} />

          <Route path="payments" element={<TransactionsPage />} />

          <Route path="wallet/top-up" element={<TopUpPage />} />

          <Route path="addresses" element={<AddressesPage />} />

          <Route path="request/new" element={<CreateServiceRequestPage />} />

          <Route path="requests" element={<OrderRequests />} />

          <Route path="requests/:id" element={<OrderDetailsRequests />} />
        </Route>

        {/* Artisan Routes */}
        <Route path="/artisan" element={<ArtisanLayout />}>
          <Route index element={<ArtisanDashboard />} />
          <Route path="profile" element={<AccountPage />} />

          <Route path="wallet" element={<WalletPage />} />

          <Route
            path="available-requests"
            element={<AvailableRequestsPage />}
          />

          <Route
            path="pending-offers"
            element={<PendingOffersPage />}
          />

          <Route
            path="active-offers"
            element={<AcceptedOffersPage />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;