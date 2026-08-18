import { BrowserRouter, Route, Routes } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard/Dashboard";
import Farmers from "./pages/Farmers/Farmers";
import Flowers from "./pages/Flowers/Flowers";
import Receipts from "./pages/Receipts/Receipts";
import Customers from "./pages/Customers/Customers";
import Sales from "./pages/Sales/Sales";
import NewSale from "./pages/Sales/NewSale";
import Payment from "./pages/Payments/Payment";
import SaleDetails from "./pages/Sales/SaleDetails";
import CustomerDetails from "./pages/Customers/CustomerLedger";
import FarmerDetails from "./pages/Farmers/FarmerDetails";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/farmers" element={<Farmers />} />
          <Route path="/flowers" element={<Flowers />} />
          <Route path="/receipts" element={<Receipts />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/sales" element={<Sales />} />
          <Route path="/sales/new" element={<NewSale />} />
          <Route path="/sales/:id/payment" element={<Payment />} />
          <Route path="/sales/:id" element={<SaleDetails />} />
          <Route path="/customers/:id" element={<CustomerDetails />} />
          <Route path="/farmers/:id" element={<FarmerDetails />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
