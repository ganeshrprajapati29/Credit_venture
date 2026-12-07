import { Route, Routes } from 'react-router-dom'
import SiteLayout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Apply from './pages/apply/Apply'
import { About, CalculatorPage, Contact, HowItWorksPage, Legal, LoanProduct, NotFound } from './pages/Info'
import { AccountLayout, Dashboard, LoanDetail, Notifications, Profile } from './pages/Account'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="loans/:key" element={<LoanProduct />} />
        <Route path="emi-calculator" element={<CalculatorPage />} />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="privacy-policy" element={<Legal page="privacy" />} />
        <Route path="terms" element={<Legal page="terms" />} />
        <Route path="loan-policy" element={<Legal page="loan" />} />
        <Route path="grievance" element={<Legal page="grievance" />} />
        <Route path="login" element={<Login />} />
        <Route path="apply" element={<Apply />} />
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="loans/:id" element={<LoanDetail />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
