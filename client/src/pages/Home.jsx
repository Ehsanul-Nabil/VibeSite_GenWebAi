// import React, { useState } from 'react'
// import { useNavigate } from 'react-router-dom'

// import Navbar from '../components/home/Navbar'
// import HeroSection from '../components/home/HeroSection'
// import HighlightsSection from '../components/home/HighlightsSection'
// import Footer from '../components/home/Footer'
// import LoginModal from '../components/LoginModal'
// import { HomeMarketplaceSection } from '../components/marketplace'
// import { useAppContext } from '../context/AppContext'

// function Home() {
//   const { user, logout } = useAppContext()
//   const navigate = useNavigate()

//   const highlights = [
//     "AI Generated Code",
//     "Fully Responsive Layouts",
//     "Production Ready Output",
//   ]

//   const [openLogin, setOpenLogin] = useState(false)
//   const [openProfile, setOpenProfile] = useState(false)

//   const handleLogOut = async () => {
//     try {
//       await logout()
//       setOpenProfile(false)
//     } catch (error) {
//       console.error("Logout error:", error)
//     }
//   }

//   return (
//     <div className='relative min-h-screen bg-[#040404] text-white overflow-hidden'>
//       <Navbar
//         userData={user}
//         openProfile={openProfile}
//         setOpenProfile={setOpenProfile}
//         setOpenLogin={setOpenLogin}
//         handleLogOut={handleLogOut}
//         navigate={navigate}
//       />

//       <HeroSection
//         userData={user}
//         navigate={navigate}
//         setOpenLogin={setOpenLogin}
//       />

//       {/* Marketplace Buy & Sell Showcase on Home Page */}
//       <HomeMarketplaceSection onOpenLogin={() => setOpenLogin(true)} />

//       <HighlightsSection
//         highlights={highlights}
//       />

//       <Footer />

//       {openLogin && (
//         <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
//       )}
//     </div>
//   )
// }

// export default Home


import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, ArrowRight } from 'lucide-react'

import Navbar from '../components/home/Navbar'
import HeroSection from '../components/home/HeroSection'
import HighlightsSection from '../components/home/HighlightsSection'
import Footer from '../components/home/Footer'
import LoginModal from '../components/LoginModal'
import { HomeMarketplaceSection } from '../components/marketplace'
import { useAppContext } from '../context/AppContext'

function Home() {
  const { user, logout } = useAppContext()
  const navigate = useNavigate()

  const highlights = [
    "AI Generated Code",
    "Fully Responsive Layouts",
    "Production Ready Output",
  ]

  const [openLogin, setOpenLogin] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)

  const handleLogOut = async () => {
    try {
      await logout()
      setOpenProfile(false)
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  const handleAutomateAiClick = () => {
    if (!user) {
      setOpenLogin(true)
      return
    }
    navigate('/automate')
  }

  return (
    <div className='relative min-h-screen bg-[#040404] text-white overflow-hidden'>
      <Navbar
        userData={user}
        openProfile={openProfile}
        setOpenProfile={setOpenProfile}
        setOpenLogin={setOpenLogin}
        handleLogOut={handleLogOut}
        navigate={navigate}
      />

      <HeroSection
        userData={user}
        navigate={navigate}
        setOpenLogin={setOpenLogin}
      />

      {/* Automate AI Entry Section */}
      <section className='relative max-w-6xl mx-auto px-6 py-12'>
        <div className='flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition'>
          <div className='flex items-start gap-4'>
            <div className='p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'>
              <Bot className='w-6 h-6' />
            </div>
            <div>
              <span className='text-xs uppercase tracking-widest text-indigo-400 font-semibold'>
                Automate AI
              </span>
              <h2 className='text-2xl font-bold mt-1'>
                Build & Run Autonomous AI Agents
              </h2>
              <p className='text-sm text-white/60 mt-1 max-w-xl'>
                Connect Gmail, Google Calendar, and Instagram to automate workflows with human-in-the-loop approvals.
              </p>
            </div>
          </div>

          <button
            onClick={handleAutomateAiClick}
            className='inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold hover:bg-white/90 transition shrink-0 cursor-pointer'
          >
            Go to Automate AI <ArrowRight className='w-4 h-4' />
          </button>
        </div>
      </section>

      {/* Marketplace Buy & Sell Showcase on Home Page */}
      <HomeMarketplaceSection onOpenLogin={() => setOpenLogin(true)} />

      <HighlightsSection
        highlights={highlights}
      />

      <Footer />

      {openLogin && (
        <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
      )}
    </div>
  )
}

export default Home