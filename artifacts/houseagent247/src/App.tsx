import { Routes, Route } from "react-router-dom";
import HomePage from "@/pages/HomePage";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import ListingsPage from "@/pages/ListingsPage";
import ListingDetailsPage from "@/pages/ListingDetailsPage";
import DashboardPage from "@/pages/DashboardPage";
import AgentDashboardPage from "@/pages/AgentDashboardPage";
import RenterDashboardPage from "@/pages/RenterDashboardPage";
import AdminPage from "@/pages/AdminPage";
import SubscriptionsPage from "@/pages/SubscriptionsPage";
import SubscriptionPage from "@/pages/SubscriptionPage";
import NewListingPage from "@/pages/NewListingPage";
import KYCPage from "@/pages/KYCPage";
import MyListingsPage from "@/pages/MyListingsPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import ReviewsPage from "@/pages/ReviewsPage";
import SettingsPage from "@/pages/SettingsPage";
import AuthCallbackPage from "@/pages/AuthCallbackPage";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/signup" element={<SignupPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/listings" element={<ListingsPage />} />
      <Route path="/listings/:id" element={<ListingDetailsPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/agent" element={<ProtectedRoute><AgentDashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/renter" element={<ProtectedRoute><RenterDashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/new" element={<ProtectedRoute><NewListingPage /></ProtectedRoute>} />
      <Route path="/dashboard/listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
      <Route path="/dashboard/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
      <Route path="/dashboard/reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
      <Route path="/dashboard/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="/dashboard/kyc" element={<ProtectedRoute><KYCPage /></ProtectedRoute>} />
      <Route path="/dashboard/subscription" element={<ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />
      <Route path="/subscriptions" element={<ProtectedRoute><SubscriptionsPage /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
    </Routes>
  );
}
