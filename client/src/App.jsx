
// import { Navigate, Route, Routes } from 'react-router-dom';
// import { Toaster } from 'react-hot-toast';
// import { MarketplaceProvider } from './context/MarketplaceContext';

// import Home from './pages/Home';

// import Dashboard from './pages/Dashboard';
// import Pricing from './pages/Pricing';
// import { AuthLayout } from './components/layout/Layout';

// import MarketplaceHome from './pages/marketplace/MarketplaceHome';
// import ListingDetailPage from './pages/marketplace/ListingDetailPage';
// import PublishListingPage from './pages/marketplace/PublishListingPage';
// import SellerDashboardPage from './pages/marketplace/SellerDashboardPage';
// import PurchasesPage from './pages/marketplace/PurchasesPage';
// import AdminModerationPage from './pages/marketplace/AdminModerationPage';

// import AutomateHome from './pages/automate/Home';
// import Agents from './pages/automate/Agents';
// import CreateAgent from './pages/automate/CreateAgent';
// import Integration from './pages/automate/Integration';
// import WorkspaceIDE from './pages/WorkspaceIDE';
// import CreateProject from './pages/CreateProject';
// import MarketplaceCheckoutPage from './pages/marketplace/MarketplaceCheckoutPage';
// import PublishedProject from './pages/PublishedProject';
// import MarketplacePreviewPage from './pages/marketplace/MarketplacePreviewPage';

// const App = () => {
//   return (
//     <MarketplaceProvider>
//       <Toaster />
//       <Routes>
//         <Route path="/" element={<Home />} />

//         {/* Protected Routes */}
//         <Route element={<AuthLayout />}>
//           {/* <Route path="/generate" element={<Generate />} /> */}
//           <Route path="/dashboard" element={<Dashboard />} />

//           {/* Marketplace Routes */}
//           <Route path="/marketplace" element={<MarketplaceHome />} />
//           <Route path="/marketplace/publish" element={<PublishListingPage />} />
//           <Route path="/marketplace/seller" element={<SellerDashboardPage />} />
//           <Route path="/marketplace/purchases" element={<PurchasesPage />} />
//           <Route path="/marketplace/admin" element={<AdminModerationPage />} />
//           <Route path="/marketplace/checkout/:idOrSlug" element={<MarketplaceCheckoutPage />} />
//           <Route path="/marketplace/listings/:idOrSlug" element={<ListingDetailPage />} />
//           <Route path="/marketplace/:id" element={<ListingDetailPage />} />
//           <Route path="/marketplace/preview/:idOrSlug" element={<MarketplacePreviewPage />} />

//           <Route path="/pricing" element={<Pricing />} />

//           {/* Automate AI Routes */}
//           <Route path="/automate" element={<AutomateHome />} />
//           <Route path="/automate/agents" element={<Agents />} />
//           <Route path="/automate/agents/new" element={<CreateAgent />} />
//           <Route path="/automate/integrations" element={<Integration />} />

//           {/* Studio / Workspace IDE Routes */}
//           <Route path="/project/:id" element={<WorkspaceIDE />} />
//           <Route path="/create" element={<CreateProject />} />
//         </Route>
//           {/* Publish Project */}
//           <Route path="/published/:id" element={<PublishedProject />} />


//         {/* Catch-all */}
//         <Route path="*" element={<Navigate to="/" replace />} />
//       </Routes>
//     </MarketplaceProvider>
//   );
// };

// export default App;


import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { MarketplaceProvider } from './context/MarketplaceContext';

import Home from './pages/Home';

import Dashboard from './pages/Dashboard';
import Pricing from './pages/Pricing';
import { AuthLayout } from './components/layout/Layout';

import MarketplaceHome from './pages/marketplace/MarketplaceHome';
import ListingDetailPage from './pages/marketplace/ListingDetailPage';
import PublishListingPage from './pages/marketplace/PublishListingPage';
import SellerDashboardPage from './pages/marketplace/SellerDashboardPage';
import PurchasesPage from './pages/marketplace/PurchasesPage';
import AdminModerationPage from './pages/marketplace/AdminModerationPage';

import AutomateHome from './pages/automate/Home';
import Agents from './pages/automate/Agents';
import CreateAgent from './pages/automate/CreateAgent';
import Integration from './pages/automate/Integration';

import VibeFusionWorkspace from './pages/vibeFusion/VibeFusionWorkspace';

import WorkspaceIDE from './pages/WorkspaceIDE';
import CreateProject from './pages/CreateProject';
import MarketplaceCheckoutPage from './pages/marketplace/MarketplaceCheckoutPage';
import PublishedProject from './pages/PublishedProject';
import MarketplacePreviewPage from './pages/marketplace/MarketplacePreviewPage';

const App = () => {
  return (
    <MarketplaceProvider>
      <Toaster />
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Protected Routes */}
        <Route element={<AuthLayout />}>
          {/* <Route path="/generate" element={<Generate />} /> */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Marketplace Routes */}
          <Route path="/marketplace" element={<MarketplaceHome />} />
          <Route path="/marketplace/publish" element={<PublishListingPage />} />
          <Route path="/marketplace/seller" element={<SellerDashboardPage />} />
          <Route path="/marketplace/purchases" element={<PurchasesPage />} />
          <Route path="/marketplace/admin" element={<AdminModerationPage />} />
          <Route path="/marketplace/checkout/:idOrSlug" element={<MarketplaceCheckoutPage />} />
          <Route path="/marketplace/listings/:idOrSlug" element={<ListingDetailPage />} />
          <Route path="/marketplace/:id" element={<ListingDetailPage />} />
          <Route path="/marketplace/preview/:idOrSlug" element={<MarketplacePreviewPage />} />

          <Route path="/pricing" element={<Pricing />} />

          {/* Automate AI Routes */}
          <Route path="/automate" element={<AutomateHome />} />
          <Route path="/automate/agents" element={<Agents />} />
          <Route path="/automate/agents/new" element={<CreateAgent />} />
          <Route path="/automate/integrations" element={<Integration />} />

          {/* VibeFusion AI Workspace Routes */}
          <Route path="/vibefusion" element={<VibeFusionWorkspace />} />
          <Route path="/vibefusion/chat" element={<VibeFusionWorkspace initialMode="chat" />} />
          <Route path="/vibefusion/compare" element={<VibeFusionWorkspace initialMode="compare" />} />
          <Route path="/vibefusion/consensus" element={<VibeFusionWorkspace initialMode="consensus" />} />

          {/* Studio / Workspace IDE Routes */}
          <Route path="/project/:id" element={<WorkspaceIDE />} />
          <Route path="/create" element={<CreateProject />} />
        </Route>

        {/* Publish Project */}
        <Route path="/published/:id" element={<PublishedProject />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MarketplaceProvider>
  );
};

export default App;